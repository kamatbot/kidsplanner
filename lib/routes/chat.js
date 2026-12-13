"use strict";

const multer = require("multer");
const chatAttachments = require("../chat-attachments");
const notificationOutbox = require("../notification-outbox");

// Long-poll tuning: cap how long a request holds open, and how many
// concurrent long-poll requests one family can have parked at once — shared
// hosting has limited connection/worker headroom, so beyond the cap a request
// just degrades to a normal (possibly-empty) immediate response.
const LONG_POLL_MS = 25000;
const MAX_WAITERS_PER_FAMILY = 10;
const MAX_CONCURRENT_ATTACHMENT_UPLOADS = 2;
const configuredAttachmentReads = Number(process.env.RL_CHAT_ATTACHMENT_READ_MAX);
const MAX_CONCURRENT_ATTACHMENT_READS = Number.isSafeInteger(configuredAttachmentReads) && configuredAttachmentReads > 0
  ? configuredAttachmentReads
  : 8;
let activeAttachmentReads = 0;
let activeAttachmentUploads = 0;

// Chat attachments get their own ceiling rather than widening the older image
// upload path. One file/request keeps memory bounded on shared hosting; 25 MB
// is large enough for normal phone clips/documents without turning family chat
// into a general-purpose file host. Voice messages have a tighter 5 MB cap,
// enforced in lib/chat-attachments.js. Text fields: roomId + durationMs.
const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: chatAttachments.MAX_BYTES, files: 1, fields: 4 },
});
function receiveAttachment(req, res, next) {
  attachmentUpload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Attachment is too large — please use a file under 25 MB." });
    }
    return res.status(400).json({ error: "Couldn't read that attachment." });
  });
}

function limitConcurrentAttachmentUploads(req, res, next) {
  if (activeAttachmentUploads >= MAX_CONCURRENT_ATTACHMENT_UPLOADS) {
    res.set("Retry-After", "5");
    return res.status(503).json({ error: "Another attachment is uploading — please try again in a moment." });
  }
  activeAttachmentUploads += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeAttachmentUploads = Math.max(0, activeAttachmentUploads - 1);
  };
  res.once("finish", release);
  res.once("close", release);
  next();
}

function limitConcurrentAttachmentReads(req, res, next) {
  if (activeAttachmentReads >= MAX_CONCURRENT_ATTACHMENT_READS) {
    res.set("Retry-After", "1");
    return res.status(503).json({ error: "Media is busy — please try again in a moment." });
  }
  activeAttachmentReads++;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeAttachmentReads--;
  };
  res.once("finish", release);
  res.once("close", release);
  next();
}

// Serve a fully decrypted media buffer with single-range support:
// Accept-Ranges always, 206 + Content-Range for a satisfiable range, 416 for
// an unsatisfiable one, and the whole body when no Range header is present.
function sendRangeable(req, res, buffer) {
  res.set("Accept-Ranges", "bytes");
  const requestedRange = String((req.headers && req.headers.range) || "").trim();
  const total = buffer.length;
  if (requestedRange) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(requestedRange);
    let start;
    let end;
    if (match && match[1]) {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : total - 1;
    } else if (match && match[2]) {
      const suffixLength = Number(match[2]);
      if (suffixLength > 0) {
        start = Math.max(0, total - suffixLength);
        end = total - 1;
      }
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= total || end < start) {
      res.set("Content-Range", `bytes */${total}`);
      return res.status(416).end();
    }
    end = Math.min(end, total - 1);
    const chunk = buffer.subarray(start, end + 1);
    res.status(206);
    res.set("Content-Range", `bytes ${start}-${end}/${total}`);
    res.set("Content-Length", String(chunk.length));
    return res.send(chunk);
  }
  res.set("Content-Length", String(total));
  return res.send(buffer);
}

const hermesThreads = require("../hermes-threads");

module.exports = (app, deps) => {
  const { chat, notifications, store, family, trips, gifs, requireAuth, requireParent, requireFamily, userRole, gifLimiter, rateLimit, envNum, buzzLimiter: configuredBuzzLimiter } = deps;
  const eventsLib = deps.events || require("../events");
  const homeworkLib = deps.homework || require("../homework");
  const buzzLimiter = configuredBuzzLimiter || ((req, res, next) => next());
  const attachmentLimiter = rateLimit
    ? rateLimit({ windowMs: 60 * 1000, max: envNum("RL_CHAT_ATTACHMENT_MAX", 10), message: "Too many attachments — please wait a minute and try again." })
    : ((req, res, next) => next());

  // Configure durable delivery once the route receives the real notification
  // implementation. Enqueue is synchronous/durable; provider I/O is performed
  // by the outbox worker after the HTTP response has been released.
  function currentDeliveryPayload(payload) {
    const currentFamily = family.getFamily(payload.familyId);
    if (!currentFamily) return null;
    return Object.assign({}, payload, {
      familyParentIds: (currentFamily.parentIds || []).filter((id) => (!Array.isArray(payload.familyParentIds) || payload.familyParentIds.includes(id))),
      familyKidUserIds: store.listKidUserIdsForFamily(currentFamily.id).filter((id) =>
        (!Array.isArray(payload.familyKidUserIds) || payload.familyKidUserIds.includes(id))
        && family.familyForKidUser(store.getUser(id))?.id === currentFamily.id),
    });
  }

  function deliverChatNotification(kind, payload) {
    // Membership can change while a failed notification is waiting to retry.
    // Resolve recipients at delivery time so removed parents/kids never receive
    // later attempts from a family they no longer belong to.
    const currentPayload = currentDeliveryPayload(payload);
    if (!currentPayload) return Promise.resolve();
    const message = chat.getMessage(payload.familyId, payload.messageId);
    if (!message || message.deleted) return Promise.resolve();
    Object.assign(currentPayload, { text: message.text, card: message.card, media: message.media });
    return kind === "chat_buzz"
      ? notifications.notifyChatBuzz(currentPayload)
      : notifications.notifyChatMessage(currentPayload);
  }

  notificationOutbox.configure({
    chat_message: (payload) => deliverChatNotification("chat_message", payload),
    chat_buzz: (payload) => deliverChatNotification("chat_buzz", payload),
  });

  function queueChatNotification(kind, payload, messageId) {
    try {
      notificationOutbox.enqueue(kind, payload, { dedupeKey: messageId });
    } catch (error) {
      // The chat message is already committed, so returning an error here would
      // invite a client retry and duplicate the message. Fall back to a detached
      // delivery attempt and surface the enqueue failure operationally.
      console.error("[chat] notification outbox enqueue failed:", error.message);
      Promise.resolve().then(() => deliverChatNotification(kind, payload)).catch((err) => console.error("[chat] fallback push failed:", err.message));
    }
  }

  // Resolve a message's sender display name — profile name only (mirrors
  // lib/routes/trips.js resolveName). postedByUserId is always a real userId
  // (parent posting as themselves, or a kid's own provisioned user account —
  // see lib/store.findOrCreateKidUser); senderId is NOT always a userId (a
  // kid message's senderId is the kid PROFILE id, not their user account id).
  function resolveSenderName(msg) {
    if (msg.senderType === "agent") return "Cuety";
    const uid = msg.postedByUserId || (msg.senderType === "kid" ? null : msg.senderId);
    if (!uid) return null;
    const u = store.getUser(uid);
    return (u && u.data && u.data.profile && u.data.profile.name) || null;
  }
  function userName(uid) {
    const u = uid && store.getUser(uid);
    return (u && u.data && u.data.profile && u.data.profile.name) || null;
  }
  function requesterKidId(req) {
    if (typeof deps.kidIdForUser === "function") return deps.kidIdForUser(req);
    return req.user && req.user.data && req.user.data.kid && req.user.data.kid.kidId;
  }
  function isPrivateHomeworkCardForKid(req, card, msg) {
    if (!req || !req.user || !req.family || userRole(req.user) !== "kid") return false;
    if (!card || card.type !== "homework") return false;
    const ownKidId = requesterKidId(req);
    const hw = card.id && typeof homeworkLib.getById === "function"
      ? homeworkLib.getById(req.family.id, card.id)
      : null;
    const allowed = hw
      ? (!!ownKidId && hw.kidId === ownKidId)
      : (!!msg && msg.senderType === "kid" && !!ownKidId && msg.senderId === ownKidId);
    return !allowed;
  }
  function decorateMessage(msg, req) {
    const out = Object.assign({}, msg, { senderName: resolveSenderName(msg) });
    if (msg.reactions) out.reactions = msg.reactions.map((r) => ({ key: r.key, userIds: r.userIds, names: r.userIds.map((id) => userName(id) || "Someone") }));
    if (req && req.family && isPrivateHomeworkCardForKid(req, out.card, out)) {
      out.card = { type: "homework", id: out.card.id, private: true, title: "Private assignment" };
    }
    if (req && req.family && userRole(req.user) === "kid" && out.replyTo && out.replyTo.messageId) {
      const target = chat.getMessage(req.family.id, out.replyTo.messageId);
      if (target && target.card && isPrivateHomeworkCardForKid(req, target.card, target)
          && target.card.title && out.replyTo.snippet === target.card.title) {
        out.replyTo = Object.assign({}, out.replyTo, { snippet: "Private assignment" });
      }
    }
    return out;
  }

  // Current family members' read marks with display names. A member who
  // left (or a deleted account) drops out even if their row still exists.
  function familyReads(fam) {
    const members = new Set([...(fam.parentIds || []), ...store.listKidUserIdsForFamily(fam.id)]);
    return chat.listReads(fam.id)
      .filter((r) => members.has(r.userId))
      .map((r) => {
        const u = store.getUser(r.userId);
        return { userId: r.userId, name: (u && u.data && u.data.profile && u.data.profile.name) || null, messageId: r.messageId, messageCreatedAt: r.messageCreatedAt, readAt: r.readAt };
      });
  }

  function familyForRequester(req) {
    return userRole(req.user) === "kid"
      ? family.familyForKidUser(req.user)
      : (family.familiesForUser(req.user.id)[0] || null);
  }

  // Native uses UI room ids ("family" / "trip:<id>") while the chat engine
  // stores the family room under the actual family id. Resolve that boundary
  // server-side and enforce the same membership rules as the message routes.
  function attachmentScopeForRoom(req, requestedRoomId) {
    const roomId = String(requestedRoomId || "family");
    if (roomId === "family") {
      const fam = familyForRequester(req);
      if (!fam) return null;
      return { roomId, scopeKey: fam.id };
    }
    if (!roomId.startsWith("trip:")) return null;
    const tripId = roomId.slice("trip:".length);
    const trip = trips.getTrip(tripId);
    if (!trip || trips.accessFor(req.user, trip) !== "member") return null;
    return { roomId, scopeKey: roomId };
  }

  function canReadAttachment(req, meta) {
    if (meta.scopeKey.startsWith("trip:")) {
      // Watch credentials only ever reach the family room.
      if (req.watchAuth) return false;
      const trip = trips.getTrip(meta.scopeKey.slice("trip:".length));
      return !!trip && trips.accessFor(req.user, trip) === "member";
    }
    const fam = familyForRequester(req);
    return !!fam && fam.id === meta.scopeKey;
  }

  function notificationText(message) {
    if (message.text) return message.text;
    const media = message.media;
    if (!media) {
      if (message.sticker) return "Sent a sticker";
      return "Sent a message";
    }
    if (media.type === "gif") return "Sent a GIF";
    if (media.type === "attachment") {
      if (media.kind === "audio") return "🎤 Voice message";
      if (media.kind === "photo") return "Sent a photo";
      if (media.kind === "video") return "Sent a video";
      return media.filename ? `Sent ${media.filename}` : "Sent a file";
    }
    return "Sent a message";
  }

  // ===================== CHAT ATTACHMENTS =====================
  // Upload is intentionally separate from sending the message. iOS first gets
  // a server-created opaque attachment descriptor, then supplies that descriptor
  // in the normal chat POST. lib/chat.js re-resolves the id against its scope,
  // so a client cannot attach a file uploaded to another family/trip.
  app.post("/api/chat/attachments", requireAuth, attachmentLimiter, limitConcurrentAttachmentUploads, receiveAttachment, async (req, res) => {
    const requestedRoom = String((req.body && req.body.roomId) || "family");
    // Watch credentials upload voice messages to the family room only.
    if (req.watchAuth && requestedRoom !== "family") return res.status(403).json({ error: "Watches can only send to the family chat." });
    const scope = attachmentScopeForRoom(req, requestedRoom);
    if (!scope) return res.status(403).json({ error: "You don't have access to that chat room." });
    if (!req.file || !req.file.buffer || !req.file.buffer.length) {
      return res.status(400).json({ error: "Choose a photo, video, or file to attach." });
    }
    if (req.watchAuth && !chatAttachments.isUnplayableAudio(req.file.mimetype)
        && chatAttachments.kindForMime(chatAttachments.normalizeMime(req.file.mimetype)) !== "audio") {
      return res.status(403).json({ error: "Watches can only send voice messages." });
    }
    try {
      const meta = await chatAttachments.saveAsync({
        scopeKey: scope.scopeKey,
        uploaderUserId: req.user.id,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        buffer: req.file.buffer,
        durationMs: req.body && req.body.durationMs,
      });
      res.set("Cache-Control", "no-store");
      res.json({ attachment: chatAttachments.mediaFor(meta) });
    } catch (e) {
      console.error("[chat] attachment upload failed:", e.message);
      if (e && e.code === "CHAT_ATTACHMENT_QUOTA") return res.status(507).json({ error: "Chat attachment storage is full." });
      if (e && e.code === "CHAT_ATTACHMENT_TOO_LARGE") return res.status(413).json({ error: e.message });
      if (e && (e.code === "CHAT_ATTACHMENT_MIME_MISMATCH" || e.code === "CHAT_ATTACHMENT_UNSAFE"
          || e.code === "CHAT_ATTACHMENT_UNSUPPORTED_AUDIO" || e.code === "CHAT_ATTACHMENT_DURATION")) {
        return res.status(400).json({ error: e.message });
      }
      res.status(500).json({ error: "Couldn't save that attachment." });
    }
  });

  // Attachment ids are unguessable, but that is not the access-control model:
  // every byte read still checks the authenticated requester's family/trip
  // membership against the encrypted metadata sidecar.
  app.get("/api/chat/attachments/:id", requireAuth, limitConcurrentAttachmentReads, async (req, res) => {
    let meta;
    try { meta = chatAttachments.readMeta(req.params.id); } catch (e) {
      console.error("[chat] attachment metadata read failed:", e.message);
      return res.status(500).json({ error: "Couldn't read that attachment." });
    }
    if (!meta || !canReadAttachment(req, meta)) return res.status(404).json({ error: "Attachment not found." });
    let record;
    try { record = await chatAttachments.readAsync(meta.id, meta); } catch (e) {
      console.error("[chat] attachment read failed:", e.message);
      return res.status(500).json({ error: "Couldn't read that attachment." });
    }
    if (!record || !canReadAttachment(req, meta)) return res.status(404).json({ error: "Attachment not found." });

    const encodedName = encodeURIComponent(meta.filename).replace(/'/g, "%27");
    const verifiedKind = chatAttachments.kindForMime(meta.mimeType);
    const inlineMedia = meta.kind === verifiedKind && (verifiedKind === "photo" || verifiedKind === "video" || verifiedKind === "audio");
    // Authenticated bytes must not survive an account switch in a shared HTTP
    // cache. The native client maintains its own session-local file cache.
    res.set("Cache-Control", "private, no-store");
    // Browser media elements honor nosniff, so verified photo/video/audio bytes need
    // their canonical MIME type and inline disposition. Other files retain the
    // download-only response used by native Quick Look and the web fallback.
    res.set("Content-Type", inlineMedia ? meta.mimeType : "application/octet-stream");
    res.set("Content-Disposition", `${inlineMedia ? "inline" : "attachment"}; filename*=UTF-8''${encodedName}`);

    // Safari, Chromium and AVPlayer use byte ranges for reliable video/audio
    // startup and seeking. Attachments are capped at 25 MB (audio 5 MB), so
    // decrypting once and slicing the authenticated buffer remains bounded.
    if (inlineMedia && (verifiedKind === "video" || verifiedKind === "audio")) {
      return sendRangeable(req, res, record.buffer);
    }
    res.set("Content-Length", String(record.buffer.length));
    res.send(record.buffer);
  });

  // ===================== CHAT =====================
  // Transport: poll-friendly REST. Plain `since`/`limit` (no `afterId`/`wait`)
  // is the original immediate-response shape — unchanged, for back-compat
  // with older clients (e.g. iOS build 20). Passing `afterId` + `wait=1` opts
  // into long-polling: respond immediately if newer messages exist, else hold
  // the connection open (up to LONG_POLL_MS) until one arrives or time's up.
  app.get("/api/chat/messages", requireAuth, requireFamily, (req, res) => {
    res.set("Cache-Control", "no-store");
    const familyId = req.family.id;
    const { since, limit, afterId, wait } = req.query;
    // `reads` is additive: older clients ignore the extra key.
    const respond = (messages) => res.json({ messages: messages.map((m) => decorateMessage(m, req)), reads: familyReads(req.family) });
    if (!wait) return respond(chat.listMessages(familyId, { since, limit }));
    const immediate = chat.listMessagesAfterId(familyId, afterId);
    if (immediate.length) return respond(immediate);
    if (chat.waiterCount(familyId) >= MAX_WAITERS_PER_FAMILY) {
      return respond([]); // over the per-family cap: behave like a normal (empty) poll
    }
    let settled = false;
    const cleanup = () => { clearTimeout(timer); chat.offMessage(familyId, onMessage); chat.offRead(familyId, onMessage); chat.offUpdate(familyId, onMessage); };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      respond([]);
    }, LONG_POLL_MS);
    // A new message, a read-receipt change or a reaction ends the wait. An
    // edited older message comes back in `updated`, never in `messages`, so
    // a client's insertion cursor can't move backwards.
    function onMessage(updatedId) {
      if (settled) return;
      settled = true;
      cleanup();
      const liveFamily = req.user && store.getUser(req.user.id) ? familyForRequester(req) : null;
      if (req.user && (!liveFamily || liveFamily.id !== familyId
          || (typeof deps.currentUser === "function" && !req.watchAuth && !deps.currentUser(req)))) {
        return res.status(403).json({ error: "Chat access changed. Please sign in again." });
      }
      const updated = typeof updatedId === "string" ? chat.getMessage(familyId, updatedId) : null;
      res.json({
        messages: chat.listMessagesAfterId(familyId, afterId).map((m) => decorateMessage(m, req)),
        reads: familyReads(liveFamily || req.family),
        updated: updated ? [decorateMessage(updated, req)] : [],
      });
    }
    chat.onMessage(familyId, onMessage);
    chat.onRead(familyId, onMessage);
    chat.onUpdate(familyId, onMessage);
    const onDisconnect = () => {
      if (settled) return;
      settled = true;
      cleanup();
    };
    // IncomingMessage.close fires when the GET request is consumed, not only
    // when its response socket closes. Observe ServerResponse for disconnects.
    if (typeof res.once === "function") res.once("close", onDisconnect);
    req.on("aborted", onDisconnect);
  });
  // Read receipts: "I've read up to this message". The reader is always the
  // session's own user; the mark only moves forward (lib/chat.js markRead).
  app.post("/api/chat/read", requireAuth, requireFamily, (req, res) => {
    const body = req.body || {};
    const roomId = body.roomId === undefined || body.roomId === null ? "family" : String(body.roomId);
    if (roomId === "hermes") {
      if (!hermesThreads.memberFor(req.family, req.user.id)) {
        return res.status(403).json({ error: "You don't have access to that chat room." });
      }
      const scopeKey = hermesThreads.scopeFor(req.user.id);
      const result = chat.markRead(scopeKey, req.user.id, body.messageId);
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      return res.json({ reads: chat.listReads(scopeKey) });
    }
    if (roomId.startsWith("trip:")) {
      const trip = trips.getTrip(roomId.slice("trip:".length));
      if (!trip || trips.accessFor(req.user, trip) !== "member") {
        return res.status(403).json({ error: "You don't have access to that chat room." });
      }
      const result = chat.markRead(roomId, req.user.id, body.messageId);
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      return res.json({ reads: chat.listReads(roomId) });
    }
    if (roomId !== "family") {
      return res.status(400).json({ error: "Unknown chat room." });
    }
    const result = chat.markRead(req.family.id, req.user.id, body.messageId);
    if (result.error) return res.status(result.status || 400).json({ error: result.error });
    res.json({ reads: familyReads(req.family) });
  });
  function validateClientCard(req, isKid, rawCard) {
    if (rawCard === undefined || rawCard === null) return { card: null };
    if (typeof rawCard !== "object" || Array.isArray(rawCard)) {
      return { error: "Invalid card.", status: 400 };
    }
    if (rawCard.type === "event") {
      const id = typeof rawCard.id === "string" ? rawCard.id.trim() : "";
      if (!id) return { error: "Invalid event card.", status: 400 };
      const ev = typeof eventsLib.getById === "function" ? eventsLib.getById(req.family.id, id) : null;
      // School-feed events aren't family events: keep them shareable with the
      // client's title (nothing server-side is revealed by an unknown id).
      if (!ev && id.startsWith("school-")) {
        const title = typeof rawCard.title === "string" ? rawCard.title.trim().slice(0, 200) : "";
        return { card: { type: "event", id: id.slice(0, 200), title: title || "Event" } };
      }
      if (!ev) return { error: "Event not found.", status: 404 };
      if (isKid) {
        const ownKidId = requesterKidId(req);
        if (ev.kidId != null && ev.kidId !== ownKidId) {
          return { error: "You don't have access to that event.", status: 403 };
        }
      }
      return { card: { type: "event", id: ev.id, title: ev.title } };
    }
    if (rawCard.type === "homework") {
      const id = typeof rawCard.id === "string" ? rawCard.id.trim() : "";
      if (!id) return { error: "Invalid homework card.", status: 400 };
      const hw = typeof homeworkLib.getById === "function" ? homeworkLib.getById(req.family.id, id) : null;
      if (!hw) return { error: "Homework item not found.", status: 404 };
      if (isKid) {
        const ownKidId = requesterKidId(req);
        if (!ownKidId || hw.kidId !== ownKidId) {
          return { error: "You don't have access to this homework item.", status: 403 };
        }
      }
      return { card: { type: "homework", id: hw.id, title: hw.title } };
    }
    if (rawCard.type === "news") {
      return { card: rawCard };
    }
    return { error: "Unsupported card type.", status: 400 };
  }
  app.post("/api/chat/messages", requireAuth, requireFamily, (req, res) => {
    const { text, card, media, replyTo, sticker, clientMessageId, expectedContext } = req.body || {};
    // Optional check-in guard: cookie/account changes cannot send an old draft
    // under another identity or family. This never selects the actor or scope.
    if (expectedContext !== undefined && (!expectedContext
        || expectedContext.userId !== req.user.id || expectedContext.familyId !== req.family.id
        || (expectedContext.role !== undefined && expectedContext.role !== userRole(req.user)))) {
      return res.status(409).json({ error: "Account changed. Cancel this draft and start again." });
    }
    // senderType/senderId are derived from the authenticated session, never
    // trusted from the request body — a kid session always posts as its own
    // kid profile id, a parent session always posts as itself.
    const isKid = userRole(req.user) === "kid";
    const checkedCard = validateClientCard(req, isKid, card);
    if (checkedCard.error) return res.status(checkedCard.status || 400).json({ error: checkedCard.error });
    let resolvedReplyTo = replyTo;
    if (replyTo && typeof replyTo === "object" && !Array.isArray(replyTo)
        && typeof replyTo.messageId === "string" && replyTo.messageId.trim()) {
      // Always resolve the quoted sender server-side; a client-supplied name is ignored.
      const target = chat.getMessage(req.family.id, replyTo.messageId.trim());
      resolvedReplyTo = Object.assign({}, replyTo, { senderName: (target && resolveSenderName(target)) || "" });
    }
    const result = chat.sendMessage(req.family.id, {
      senderType: isKid ? "kid" : "parent",
      senderId: isKid ? req.user.data.kid.kidId : req.user.id,
      postedByUserId: req.user.id,
      text,
      card: checkedCard.card,
      media,
      replyTo: resolvedReplyTo,
      sticker,
      clientMessageId,
    });
    if (result.error) return res.status(result.status || 400).json({ error: result.error });
    const payload = {
      familyParentIds: [...req.family.parentIds],
      familyKidUserIds: store.listKidUserIdsForFamily(req.family.id),
      senderUserId: req.user.id,
      senderName: req.user.data.profile.name || "Family chat",
      familyId: req.family.id,
      text: notificationText(result.message),
      messageId: result.message.id,
    };
    if (!result.existing) queueChatNotification("chat_message", payload, result.message.id);
    if (isKid && !result.existing && require("../hermes").isHermesMention(result.message.text)) {
      // A fixed navigation hint never enters the adult gateway or repeats the
      // child's request. Their companion conversation stays in the private room.
      chat.sendMessage(req.family.id, { senderType: "agent", text: "For AI help, open your private companion in Chat → Cuety. Your companion can help you work through a problem one step at a time." });
    }
    if (!isKid && !result.existing && require("../hermes").isHermesMention(result.message.text)) {
      require("../family-assistant").handleAsync({ fam: req.family, scopeKey: req.family.id, message: result.message });
    }
    const decorated = decorateMessage(result.message, req);
    if (clientMessageId) {
      decorated.clientMessageId = clientMessageId;
      return res.json({ message: decorated, clientMessageId });
    }
    res.json({ message: decorated });
  });
  app.post("/api/chat/buzz", requireAuth, buzzLimiter, requireFamily, (req, res) => {
    const { text, sticker } = req.body || {};
    if (sticker !== undefined && sticker !== null) {
      return res.status(400).json({ error: "Buzz messages cannot include stickers." });
    }
    const isKid = userRole(req.user) === "kid";
    const result = chat.sendMessage(req.family.id, {
      senderType: isKid ? "kid" : "parent",
      senderId: isKid ? req.user.data.kid.kidId : req.user.id,
      postedByUserId: req.user.id,
      text,
      buzz: true,
    });
    if (result.error) return res.status(400).json({ error: result.error });
    const payload = {
      familyParentIds: [...req.family.parentIds],
      familyKidUserIds: store.listKidUserIdsForFamily(req.family.id),
      senderUserId: req.user.id,
      senderName: req.user.data.profile.name || "Family chat",
      familyId: req.family.id,
      text: result.message.text,
      messageId: result.message.id,
    };
    queueChatNotification("chat_buzz", payload, result.message.id);
    res.json({ message: decorateMessage(result.message, req) });
  });
  // Any parent may delete any message (parent-admin control, UGC review 1.2).
  // Kids may never delete — requireParent enforces that at the route level.
  app.delete("/api/chat/messages/:id", requireAuth, requireParent, requireFamily, (req, res) => {
    const result = chat.deleteMessage(req.family.id, req.user.id, req.params.id);
    if (result.error) return res.status(400).json({ error: result.error });
    res.json({ message: result.message });
  });
  // Toggle one of the five reactions on a message as the session's own user.
  app.post("/api/chat/messages/:id/reactions", requireAuth, requireFamily, (req, res) => {
    const result = chat.toggleReaction(req.family.id, req.user.id, req.params.id, (req.body || {}).reaction);
    if (result.error) return res.status(result.status || 400).json({ error: result.error });
    res.json({ message: decorateMessage(result.message, req) });
  });
  app.post("/api/chat/messages/:id/flag", requireAuth, requireFamily, (req, res) => {
    const result = chat.flagMessage(req.family.id, req.user.id, req.params.id, (req.body || {}).reason);
    if (result.error) return res.status(400).json({ error: result.error });
    res.json({ message: result.message });
  });

  // Drives the iOS chat room list: Family (if the user has one — guests with
  // zero families get none, no 404) + one per trip they're a MEMBER of.
  // requireAuth only (not requireFamily) — a guest has no family and must
  // still see their trip rooms. Mirrors server.js requireFamily's own
  // family-resolution logic without that middleware's "404 if none" behavior.
  app.get("/api/chat/rooms", requireAuth, (req, res) => {
    res.set("Cache-Control", "no-store");
    const unreadFor = (scopeKey) => (typeof chat.unreadCount === "function" ? chat.unreadCount(scopeKey, req.user.id) : 0);
    const rooms = [];
    const fam = userRole(req.user) === "kid" ? family.familyForKidUser(req.user) : (family.familiesForUser(req.user.id)[0] || null);
    if (fam) {
      rooms.push({
        roomId: "family",
        title: fam.name || "Family chat",
        kind: "family",
        unreadCount: unreadFor(fam.id),
      });
    }
    // Everyone with a family login has a private thread with Cuety
    // (lib/hermes-threads.js; docs/HERMES-THREADS-CONTRACT.md).
    if (fam && hermesThreads.memberFor(fam, req.user.id)) {
      rooms.push({
        roomId: "hermes",
        title: "Cuety",
        kind: "assistant",
        unreadCount: unreadFor(hermesThreads.scopeFor(req.user.id)),
      });
    }
    // kid-read trip access never yields "member" (kids get no trip chat —
    // docs/TRIPS-PLAN.md permission matrix), so this naturally excludes them.
    for (const trip of trips.allTrips()) {
      if (trips.accessFor(req.user, trip) === "member") {
        const roomId = "trip:" + trip.id;
        rooms.push({
          roomId,
          tripId: trip.id,
          title: trip.name,
          memberCount: trip.members.length,
          kind: "trip",
          unreadCount: unreadFor(roomId),
        });
      }
    }
    // Native iOS decodes this endpoint as a bare [ChatRoom] array. Keep the
    // wire shape aligned with APIClient.chatRooms() and the Trips API contract.
    res.json(rooms);
  });

  // ----- GIFs (Giphy proxy) -----
  // The client never calls Giphy directly (connect-src stays 'self') — this
  // proxies trending/search so the API key never reaches the browser. Every
  // request is pinned server-side to rating=pg (see lib/gifs.js) — this is a
  // kids' app and that is non-negotiable. If GIPHY_API_KEY is unset the
  // feature is simply off ({ gifs: [] }), not an error.
  app.get("/api/gifs/trending", requireAuth, gifLimiter, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const result = await gifs.trending(req.query.limit);
      res.json(result);
    } catch (e) {
      console.error("[gifs] trending error:", e.message);
      res.status(502).json({ error: "GIFs unavailable" });
    }
  });
  app.get("/api/gifs/search", requireAuth, gifLimiter, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const result = await gifs.search(req.query.q, req.query.limit);
      res.json(result);
    } catch (e) {
      console.error("[gifs] search error:", e.message);
      res.status(502).json({ error: "GIFs unavailable" });
    }
  });
};
