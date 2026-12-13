"use strict";
/**
 * Family chat — net-new for Fam ETC (not a copy-ready RetireOdds component).
 *
 * Storage: SQLite (lib/chat-store.js, better-sqlite3) is the primary backend
 * so a chat message append no longer re-serializes/re-encrypts the whole
 * db.json datastore (see lib/db.js). Each message body/card is encrypted at
 * rest individually (same fallback-to-plaintext-when-keyless policy as
 * lib/db.js — see lib/datacrypto.js), decrypted on read.
 *
 * FALLBACK: if better-sqlite3 fails to load (e.g. a host without a prebuilt
 * binary for its platform/Node version), we catch that once here and keep
 * the original db.json-backed implementation working unchanged. The backend
 * is chosen once at module load — see `getBackend()` / GET /api/health.
 *
 * One-way migration: on first load with the sqlite backend live, if the
 * legacy JSON store (root.chats) has messages and the sqlite table is still
 * empty, every message is copied across (same ids/timestamps) and root.chats
 * is deleted from db.json — so the JSON file stops carrying chat weight.
 *
 * Apple UGC review (1.2) + APP-BRIEF.md "Kids' privacy & compliance" require:
 *   - any PARENT can delete any message in the family (parent-admin control)
 *   - messages carry a report/flag field
 *   - members (parents) can be removed from the family (see lib/family.js)
 *
 * Structured cards: a message may carry a `card` referencing a homework item
 * or calendar event (e.g. { type: "homework", id }) so chat can deep-link
 * into other Fam ETC surfaces without duplicating their data.
 *
 * Transport: REST polling (lib/routes/chat.js), including a long-poll mode
 * (afterId + wait) — `onMessage`/`offMessage`/`waiterCount` below are the
 * per-family waiter registry that route uses; sendMessage() wakes it.
 *
 * Scope generalization (Phase B, Trips): every function below takes a scope
 * key, not strictly a familyId — chat-store/db already treat it as an opaque
 * string (SQLite `family_id` column, JSON `root.chats[key]`). A scope key is
 * either a real familyId (unchanged behavior) or `"trip:" + tripId` (a trip's
 * chat room — docs/TRIPS-PLAN.md). The only place scope-specific rules live
 * is existence checks (sendMessage) and delete permission (deleteMessage);
 * everything else (validation, storage, the waiter registry) is generic.
 * lib/trips.js never requires this module, so a require is cycle-safe, but it
 * is required lazily anyway to keep this module loadable standalone.
 */
const crypto = require("crypto");
const { EventEmitter } = require("events");
const db = require("./db");
const family = require("./family");
const chatAttachments = require("./chat-attachments");

const TRIP_SCOPE_PREFIX = "trip:";
function isTripScope(scopeKey) {
  return typeof scopeKey === "string" && scopeKey.startsWith(TRIP_SCOPE_PREFIX);
}
let _trips = null;
// Private one-to-one Cuety rooms (lib/hermes-threads.js), scope "hermes:<userId>".
const HERMES_SCOPE_PREFIX = "hermes:";
function isHermesScope(scopeKey) {
  return typeof scopeKey === "string" && scopeKey.startsWith(HERMES_SCOPE_PREFIX);
}
function hermesThreadsLib() { return require("./hermes-threads"); }
function tripsLib() {
  if (!_trips) _trips = require("./trips"); // lazy: avoid a require cycle at module-load time
  return _trips;
}

let sqliteStore = null;
let backend = "json";
try {
  sqliteStore = require("./chat-store");
  backend = "sqlite";
} catch (e) {
  console.warn("[chat] better-sqlite3 unavailable — falling back to JSON-backed chat storage:", e.message);
}

function getBackend() {
  return backend;
}

// Allowlisted My Corner sticker ids (matches public/img/stickers/*.png).
const STICKERS = new Set([
  "dancing-dino",
  "clever-fox",
  "joyful-panda",
  "happy-capybara",
  "pizza-slice",
  "lucky-frog",
  "space-rocket",
  "reading-bear",
  "soccer-ball",
]);

// Rolling window read, newest-last, capped so a long-lived family thread
// can't blow memory on every fetch.
const PAGE_CAP = 200;
function pageLimit(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return PAGE_CAP;
  return Math.min(PAGE_CAP, Math.floor(n));
}

function msgId() {
  return "m_" + crypto.randomBytes(9).toString("hex");
}

// ===================== JSON-backed storage (legacy / fallback) =====================
function root() {
  const r = db.load();
  if (!r.chats) r.chats = {}; // familyId -> { messages: [...] }
  return r;
}
function threadFor(familyId) {
  const r = root();
  if (!r.chats[familyId]) r.chats[familyId] = { messages: [] };
  return r.chats[familyId];
}
function normalizeBuzz(msg) {
  if (msg) msg.buzz = msg.buzz === true;
  return msg;
}
const jsonImpl = {
  insert(msg, fingerprint) {
    const thread = threadFor(msg.familyId);
    thread.messages.push(msg);
    if (fingerprint) (thread.receipts ||= {})[msg.id] = fingerprint;
    db.persist();
  },
  receipt(scopeKey, id) { return threadFor(scopeKey).receipts?.[id] || null; },
  update() {
    db.persist(); // caller already mutated the live object returned by getMessage()
  },
  getMessage(familyId, id) {
    return normalizeBuzz(threadFor(familyId).messages.find((m) => m.id === id) || null);
  },
  listMessages(familyId, { since, limit } = {}) {
    let msgs = threadFor(familyId).messages;
    if (since) msgs = msgs.filter((m) => m.createdAt > since);
    const cap = pageLimit(limit);
    return msgs.slice(-cap).map(normalizeBuzz);
  },
  listAfterId(familyId, afterId) {
    const msgs = threadFor(familyId).messages;
    if (!afterId) return msgs.slice(-PAGE_CAP).map(normalizeBuzz);
    const idx = msgs.findIndex((m) => m.id === afterId);
    if (idx === -1) return msgs.slice(-PAGE_CAP).map(normalizeBuzz);
    return msgs.slice(idx + 1, idx + 1 + PAGE_CAP).map(normalizeBuzz);
  },
  getRead(scopeKey, userId) { return root().chatReads?.[scopeKey]?.[userId] || null; },
  setRead(scopeKey, read) {
    const r = root();
    ((r.chatReads ||= {})[scopeKey] ||= {})[read.userId] = read;
    db.persist();
  },
  listReads(scopeKey) { return Object.values(root().chatReads?.[scopeKey] || {}); },
  deleteUserReads(userId) {
    const r = root();
    let changed = false;
    for (const reads of Object.values(r.chatReads || {})) if (reads[userId]) { delete reads[userId]; changed = true; }
    if (changed) db.persist();
  },
  deleteScope(scopeKey) {
    const r = root();
    delete r.chats[scopeKey];
    if (r.chatReads) delete r.chatReads[scopeKey];
    db.persist();
  },
};

// ===================== SQLite-backed storage =====================
// chat-store.js encrypts body_enc and card_enc at rest; pack optional
// replyTo/sticker metadata inside card_enc when present so both stay encrypted
// at rest without altering chat-store's schema or public interface.
function packForSqlite(msg) {
  if (!msg || (!msg.replyTo && !msg.sticker)) return msg;
  return Object.assign({}, msg, {
    card: {
      __famEnvelope: 1,
      card: msg.card || null,
      replyTo: msg.replyTo || null,
      sticker: msg.sticker || null,
    },
  });
}
function unpackFromSqlite(msg) {
  if (!msg) return msg;
  if (msg.card && msg.card.__famEnvelope === 1) {
    const env = msg.card;
    msg.card = env.card || null;
    if (env.replyTo) msg.replyTo = env.replyTo;
    if (env.sticker) msg.sticker = env.sticker;
  }
  return msg;
}
const sqliteImpl = sqliteStore && {
  insert(msg, fingerprint) { sqliteStore.insert(packForSqlite(msg), fingerprint); },
  receipt(scopeKey, id) { return sqliteStore.receipt(scopeKey, id); },
  update(msg) { sqliteStore.update(packForSqlite(msg)); },
  getMessage(familyId, id) { return unpackFromSqlite(sqliteStore.get(familyId, id)); },
  listMessages(familyId, { since, limit } = {}) {
    const cap = pageLimit(limit);
    return sqliteStore.list(familyId, since, cap).map(unpackFromSqlite);
  },
  listAfterId(familyId, afterId) {
    return sqliteStore.listAfterId(familyId, afterId, PAGE_CAP).map(unpackFromSqlite);
  },
  getRead(scopeKey, userId) { return sqliteStore.getRead(scopeKey, userId); },
  setRead(scopeKey, read) { sqliteStore.setRead(scopeKey, read); },
  listReads(scopeKey) { return sqliteStore.listReads(scopeKey); },
  deleteUserReads(userId) { sqliteStore.deleteUserReads(userId); },
  deleteScope(scopeKey) { sqliteStore.deleteScope(scopeKey); },
};

const impl = backend === "sqlite" ? sqliteImpl : jsonImpl;

// One-way migration, guarded by "sqlite table is still empty" so it only ever
// runs once (subsequent boots see a non-empty table and skip it instantly).
function migrateFromJsonToSqlite() {
  if (backend !== "sqlite" || !sqliteStore.isEmpty()) return;
  const r = db.load();
  const chats = r.chats;
  if (!chats || typeof chats !== "object") return;
  let families = 0;
  let messages = 0;
  for (const familyId of Object.keys(chats)) {
    const msgs = (chats[familyId] && Array.isArray(chats[familyId].messages)) ? chats[familyId].messages : [];
    if (!msgs.length) continue;
    families++;
    for (const msg of msgs) {
      sqliteStore.insert(packForSqlite(Object.assign({}, msg, { familyId })), chats[familyId].receipts?.[msg.id]);
      messages++;
    }
  }
  if (messages > 0) {
    delete r.chats;
    db.persist();
    console.log(`[chat] migrated ${messages} message(s) across ${families} family thread(s) from db.json to SQLite; cleared root.chats`);
  }
}
migrateFromJsonToSqlite();

// ===================== waiter registry (long-poll) =====================
// One EventEmitter, one event name per scope ("msg:<scopeKey>"). sendMessage
// emits; lib/routes/chat.js and lib/routes/trips.js each subscribe per
// in-flight GET request and use listenerCount as the per-scope concurrent-
// waiter cap (shared hosting protection) — no separate bookkeeping structure
// needed, and it works for a trip scope key exactly as it does for a familyId.
const emitter = new EventEmitter();
emitter.setMaxListeners(0);
function onMessage(scopeKey, cb) { emitter.on("msg:" + scopeKey, cb); }
function offMessage(scopeKey, cb) { emitter.off("msg:" + scopeKey, cb); }
function waiterCount(scopeKey) { return emitter.listenerCount("msg:" + scopeKey); }
// Read-receipt changes wake the same long-poll waiters through a separate
// event so the waiter cap above still counts each request once.
function onRead(scopeKey, cb) { emitter.on("read:" + scopeKey, cb); }
function offRead(scopeKey, cb) { emitter.off("read:" + scopeKey, cb); }
// In-place edits (reactions) of an existing message, with that message's id.
function onUpdate(scopeKey, cb) { emitter.on("update:" + scopeKey, cb); }
function offUpdate(scopeKey, cb) { emitter.off("update:" + scopeKey, cb); }

// ===================== validation (shared by both backends) =====================
// Media is a strict allowlist, not a sanitizer. GIFs continue to accept only
// Giphy HTTPS URLs. Uploaded photos/videos/files must point at an attachment
// that the server itself created for THIS chat scope; all client-supplied
// metadata is replaced with the canonical sidecar metadata before storage.
function isGiphyHttpsUrl(u) {
  if (typeof u !== "string" || !u) return false;
  let parsed;
  try {
    parsed = new URL(u);
  } catch (e) {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  return parsed.hostname === "giphy.com" || parsed.hostname.endsWith(".giphy.com");
}
function clampDim(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.min(v, 800);
}
function validateMedia(scopeKey, media, uploaderUserId, expectedMessageId) {
  if (!media || typeof media !== "object") return null;
  if (media.type === "attachment") {
    try { return chatAttachments.validateMediaForScope(scopeKey, media, uploaderUserId, expectedMessageId); } catch (e) { return null; }
  }
  if (media.type !== "gif") return null;
  if (!isGiphyHttpsUrl(media.url) || !isGiphyHttpsUrl(media.previewUrl)) return null;
  return {
    type: "gif",
    url: media.url,
    previewUrl: media.previewUrl,
    width: clampDim(media.width),
    height: clampDim(media.height),
  };
}

// ===================== public API (unchanged shape) =====================
// Sender may be a parent (senderType "parent", senderId = user id) or posting
// on behalf of a kid profile (senderType "kid", senderId = kid id, postedBy =
// the parent's device/session that sent it — kids have no login of their own,
// but a shared-device flow can let them type into a parent-authenticated app)
// in a family scope, or a trip member (senderType "member", senderId = user
// id — kids never get trip chat, see docs/TRIPS-PLAN.md permission matrix) in
// a trip scope. The family-scoped Cuety bridge uses senderType "agent" with
// the fixed sender id "hermes" and no postedByUserId.
function retryMessageId(scopeKey, actingUserId, senderType, senderId, clientMessageId) {
  return "m_" + crypto.createHash("sha256")
    .update(JSON.stringify([scopeKey, actingUserId, senderType, senderId, clientMessageId])).digest("hex").slice(0, 18);
}

// Read-only retry lookup lets expensive responders acknowledge an accepted
// request before applying new-turn quotas. sendMessage still checks conflicts.
function findRetryMessage(scopeKey, { senderType, senderId, postedByUserId, clientMessageId }) {
  const actingUserId = postedByUserId || (isTripScope(scopeKey) ? senderId : (senderType === "parent" ? senderId : null));
  if (!actingUserId || typeof clientMessageId !== "string" || !/^[A-Za-z0-9_-]{16,80}$/.test(clientMessageId)) return null;
  return impl.getMessage(scopeKey, retryMessageId(scopeKey, actingUserId, senderType, senderId, clientMessageId));
}

function normalizeSticker(sticker) {
  if (sticker === undefined || sticker === null) return { sticker: null };
  if (typeof sticker !== "object" || Array.isArray(sticker) || typeof sticker.id !== "string" || !STICKERS.has(sticker.id)) {
    return { error: "Invalid sticker.", status: 400 };
  }
  return { sticker: { id: sticker.id } };
}

function normalizeReplyTo(replyTo) {
  if (replyTo === undefined || replyTo === null) return { replyTo: null };
  if (typeof replyTo !== "object" || Array.isArray(replyTo) || typeof replyTo.messageId !== "string" || !replyTo.messageId.trim()) {
    return { error: "Invalid reply target.", status: 400 };
  }
  const messageId = replyTo.messageId.trim().slice(0, 120);
  const senderName = typeof replyTo.senderName === "string" ? replyTo.senderName.trim().slice(0, 80) : "";
  const snippet = typeof replyTo.snippet === "string" ? replyTo.snippet.trim().slice(0, 240) : "";
  return { replyTo: { messageId, senderName, snippet } };
}

function sendMessage(scopeKey, { senderType, senderId, postedByUserId, text, card, media, buzz, replyTo, sticker, clientMessageId }) {
  if (isTripScope(scopeKey)) {
    const trip = tripsLib().getTrip(scopeKey.slice(TRIP_SCOPE_PREFIX.length));
    if (!trip) return { error: "Trip not found." };
  } else if (isHermesScope(scopeKey)) {
    // A private Cuety thread exists while its owner is still in a family.
    if (!hermesThreadsLib().ownerOfScope(scopeKey)) return { error: "Thread not found." };
  } else {
    const fam = family.getFamily(scopeKey);
    if (!fam) return { error: "Family not found." };
  }
  const isBuzz = buzz === true;
  const body = String(text || "").trim().slice(0, 4000);
  if (card?.type === "news") {
    let url;
    try { url = new URL(card.url); } catch (_) { return { error: "Invalid news article link." }; }
    if (typeof card.url !== "string" || card.url.length > 2048 || /[\u0000-\u0020\u007f]/.test(card.url)
        || url.protocol !== "https:" || url.username || url.password || !url.hostname
        || typeof card.id !== "string" || !card.id.trim() || typeof card.title !== "string" || !card.title.trim()) {
      return { error: "Invalid news article card." };
    }
    card = { type: "news", id: card.id.slice(0, 200), title: card.title.trim().slice(0, 300), url: url.href,
      source: typeof card.source === "string" ? card.source.trim().slice(0, 100) : url.hostname };
  }
  if (isBuzz && ((card !== undefined && card !== null) || (media !== undefined && media !== null))) {
    return { error: "Buzz messages cannot include cards or media." };
  }
  if (isBuzz && sticker !== undefined && sticker !== null) {
    return { error: "Buzz messages cannot include stickers.", status: 400 };
  }
  const checkedSticker = normalizeSticker(sticker);
  if (checkedSticker.error) return checkedSticker;
  const checkedReply = normalizeReplyTo(replyTo);
  if (checkedReply.error) return checkedReply;
  const validSticker = checkedSticker.sticker;
  const validReply = checkedReply.replyTo;

  const actingUserId = postedByUserId || (isTripScope(scopeKey) ? senderId : (senderType === "parent" ? senderId : null));
  // Optional transport idempotency. A retry after a lost response returns the
  // same row, including attachment claims, rather than creating a second post.
  // The id and receipt are bound to the server-derived actor AND room.
  if (clientMessageId !== undefined && (typeof clientMessageId !== "string"
      || !/^[A-Za-z0-9_-]{16,80}$/.test(clientMessageId) || !actingUserId)) {
    return { error: "Invalid message retry key.", status: 400 };
  }
  const fingerprintParts = [
    body, card || null, media?.type === "attachment" ? { type: "attachment", attachmentId: media.attachmentId } : media || null, isBuzz,
  ];
  if (validReply) fingerprintParts.push({ replyTo: validReply });
  if (validSticker) fingerprintParts.push({ sticker: validSticker });
  const fingerprint = clientMessageId ? crypto.createHash("sha256").update(JSON.stringify(fingerprintParts)).digest("hex") : null;
  const messageId = clientMessageId ? retryMessageId(scopeKey, actingUserId, senderType, senderId, clientMessageId) : msgId();
  if (clientMessageId) {
    const prior = impl.getMessage(scopeKey, messageId);
    if (prior) {
      if (impl.receipt(scopeKey, messageId) !== fingerprint) return { error: "That retry key belongs to a different message.", status: 409 };
      return { message: prior, existing: true };
    }
  }
  let storedReply = null;
  if (validReply) {
    const target = impl.getMessage(scopeKey, validReply.messageId);
    if (!target || target.deleted) {
      return { error: "The message you're replying to is unavailable.", status: 400 };
    }
    // The quote is derived from the stored target, never from the client, so
    // a reply can't put words in someone else's mouth. senderName comes from
    // the route (resolved from the target's sender) or the stored message.
    const targetText = target.text ? String(target.text).trim() : "";
    storedReply = {
      messageId: target.id,
      senderName: validReply.senderName || target.senderName || "",
      snippet: (targetText || (target.card && target.card.title) || (target.sticker ? "Sticker" : "") || (target.media ? "Attachment" : "")).slice(0, 240),
    };
  }
  let validMedia = isBuzz ? null : validateMedia(scopeKey, media, actingUserId, clientMessageId ? messageId : undefined);
  // Never silently discard a failed attachment and send only its caption.
  if (media?.type === "attachment" && !validMedia) return { error: "That attachment is unavailable or already sent.", status: 409 };
  if (validMedia && validMedia.type === "attachment") {
    try {
      validMedia = chatAttachments.claimForMessage(validMedia.attachmentId, scopeKey, actingUserId, messageId);
    } catch (e) {
      return { error: "Couldn't attach that file. Please retry.", status: 503 };
    }
    if (!validMedia) return { error: "That attachment is already sent.", status: 409 };
  }
  if (isBuzz ? !body : (!body && !card && !validMedia && !validSticker)) return { error: "Message is empty." };
  const st = senderType === "agent" ? "agent" : (isTripScope(scopeKey) ? "member" : (senderType === "kid" ? "kid" : "parent"));
  const isAgent = st === "agent";
  const msg = {
    id: messageId,
    familyId: scopeKey,
    senderType: st,
    senderId: isAgent ? "hermes" : senderId,
    postedByUserId: isAgent ? null : (postedByUserId || (isTripScope(scopeKey) ? senderId : (senderType === "parent" ? senderId : null))),
    text: body,
    card: card || null, // homework/event references or a validated news article link
    media: validMedia, // Giphy descriptor or private attachment descriptor
    buzz: isBuzz,
    createdAt: new Date().toISOString(),
    deleted: false,
    deletedBy: null,
    flagged: false,
    flagReason: null,
    flaggedBy: null,
  };
  if (storedReply) msg.replyTo = storedReply;
  if (validSticker) msg.sticker = validSticker;
  if (isAgent) msg.senderName = "Cuety";
  try { impl.insert(msg, fingerprint); }
  catch (error) {
    if (validMedia?.type === "attachment") {
      try { chatAttachments.releaseClaim(validMedia.attachmentId, messageId); } catch (_) { /* deterministic retry can recover the claim */ }
    }
    throw error;
  }
  emitter.emit("msg:" + scopeKey);
  return { message: msg };
}

function listMessages(scopeKey, opts) {
  return impl.listMessages(scopeKey, opts);
}

function getMessage(scopeKey, messageId) {
  return impl.getMessage(scopeKey, messageId);
}

// Position-based cursor for long-polling: everything strictly after the
// message with id `afterId` (insertion order). No cursor (or an unknown one)
// returns the same recent window as listMessages().
// Account deletion only: permanently removes a whole room's history.
function deleteScope(scopeKey) {
  impl.deleteScope(String(scopeKey));
}

function listMessagesAfterId(scopeKey, afterId) {
  return impl.listAfterId(scopeKey, afterId);
}

// ===================== read receipts =====================
// One high-water mark per user per scope: "has read up to message X". The
// mark only moves forward (by the message's createdAt), so a stale client or
// an out-of-order request can never un-read anything. Callers authorize
// membership; this validates that the message belongs to the scope.
function markRead(scopeKey, userId, messageId) {
  if (!userId) return { error: "Not signed in." };
  const msg = impl.getMessage(scopeKey, String(messageId || ""));
  if (!msg) return { error: "Message not found.", status: 404 };
  const current = impl.getRead(scopeKey, userId);
  if (current && (current.messageId === msg.id || current.messageCreatedAt > msg.createdAt)) {
    return { read: current, changed: false };
  }
  const read = { userId, messageId: msg.id, messageCreatedAt: msg.createdAt, readAt: new Date().toISOString() };
  impl.setRead(scopeKey, read);
  emitter.emit("read:" + scopeKey);
  return { read, changed: true };
}

function listReads(scopeKey) {
  return impl.listReads(scopeKey);
}

function isOwnMessage(msg, userId) {
  if (!msg || !userId) return false;
  if (msg.postedByUserId && msg.postedByUserId === userId) return true;
  if ((msg.senderType === "parent" || msg.senderType === "member") && msg.senderId === userId) return true;
  return false;
}

function unreadCount(scopeKey, userId) {
  if (!scopeKey || !userId) return 0;
  const read = impl.getRead(scopeKey, userId);
  let msgs;
  if (read && read.messageId) {
    const anchor = impl.getMessage(scopeKey, read.messageId);
    msgs = anchor
      ? impl.listAfterId(scopeKey, read.messageId)
      : impl.listMessages(scopeKey, { since: read.messageCreatedAt });
  } else {
    msgs = impl.listMessages(scopeKey);
  }
  let count = 0;
  for (const m of msgs) {
    if (!m || m.deleted) continue;
    if (isOwnMessage(m, userId)) continue;
    count += 1;
  }
  return count;
}

// ===================== reactions =====================
// A fixed set of eight (WhatsApp-style), stored by key (clients map keys to emoji). Each user
// can add each reaction once; reacting again removes it. Stored in the
// message body, so reactions are encrypted at rest like the text.
const REACTIONS = ["thumbsup", "heart", "laugh", "wow", "sad", "pray", "fire", "party"];

function toggleReaction(scopeKey, userId, messageId, reaction) {
  if (!userId) return { error: "Not signed in." };
  if (!REACTIONS.includes(reaction)) return { error: "Unknown reaction.", status: 400 };
  const msg = impl.getMessage(scopeKey, String(messageId || ""));
  if (!msg) return { error: "Message not found.", status: 404 };
  if (msg.deleted) return { error: "That message was deleted.", status: 409 };
  const reactions = (msg.reactions || []).map((r) => ({ key: r.key, userIds: [...r.userIds] }));
  let entry = reactions.find((r) => r.key === reaction);
  if (!entry) { entry = { key: reaction, userIds: [] }; reactions.push(entry); }
  const had = entry.userIds.includes(userId);
  entry.userIds = had ? entry.userIds.filter((id) => id !== userId) : [...entry.userIds, userId];
  msg.reactions = REACTIONS.map((key) => reactions.find((r) => r.key === key)).filter((r) => r && r.userIds.length);
  impl.update(msg);
  emitter.emit("update:" + scopeKey, msg.id);
  return { message: msg, added: !had };
}

// Account deletion: a deleted user's marks disappear from every room.
function deleteUserReads(userId) {
  impl.deleteUserReads(userId);
}

// Family scope: any PARENT in the family may delete any message — required
// parental control for UGC review, not just the message's own sender. Trip
// scope: the trip owner or the message's own author (docs/TRIPS-PLAN.md
// permission matrix — trip editors have no admin-delete-any power).
function deleteMessage(scopeKey, requestingUserId, messageId) {
  if (isTripScope(scopeKey)) {
    const trip = tripsLib().getTrip(scopeKey.slice(TRIP_SCOPE_PREFIX.length));
    if (!trip) return { error: "Trip not found." };
    const msg = impl.getMessage(scopeKey, messageId);
    if (!msg) return { error: "Message not found." };
    const isOwner = tripsLib().isOwner(trip, requestingUserId);
    const isAuthor = msg.senderId === requestingUserId;
    if (!isOwner && !isAuthor) return { error: "Only the trip owner or the message's author can delete it." };
    const attachmentId = msg.media && msg.media.type === "attachment" ? msg.media.attachmentId : null;
    msg.deleted = true;
    msg.deletedBy = requestingUserId;
    msg.text = "";
    msg.media = null;
    msg.reactions = [];
    delete msg.replyTo;
    delete msg.sticker;
    impl.update(msg);
    if (attachmentId) { try { chatAttachments.removeForMessage(attachmentId, msg.id); } catch (_) {} }
    return { message: msg };
  }
  const fam = family.getFamily(scopeKey);
  if (!fam) return { error: "Family not found." };
  if (!fam.parentIds.includes(requestingUserId)) return { error: "Only a parent in this family can delete a message." };
  const msg = impl.getMessage(scopeKey, messageId);
  if (!msg) return { error: "Message not found." };
  const attachmentId = msg.media && msg.media.type === "attachment" ? msg.media.attachmentId : null;
  msg.deleted = true;
  msg.deletedBy = requestingUserId;
  msg.text = ""; // scrub content on delete; keep the tombstone for ordering
  msg.media = null;
  msg.reactions = [];
  delete msg.replyTo;
  delete msg.sticker;
  impl.update(msg);
  if (attachmentId) { try { chatAttachments.removeForMessage(attachmentId, msg.id); } catch (_) {} }
  return { message: msg };
}

// Report/flag path (any scope member's client can call this — kids posting
// via a parent-authenticated session included). Distinct from delete: a flag
// surfaces the message for a parent/owner to review, it doesn't remove it.
function flagMessage(scopeKey, flaggedByUserId, messageId, reason) {
  const msg = impl.getMessage(scopeKey, messageId);
  if (!msg) return { error: "Message not found." };
  msg.flagged = true;
  msg.flagReason = String(reason || "").slice(0, 300) || null;
  msg.flaggedBy = flaggedByUserId || null;
  impl.update(msg);
  return { message: msg };
}

// Replace a message's card in place (a Cuety nudge recording which button
// was pressed). Text, sender and ordering never change.
function updateCard(scopeKey, messageId, card) {
  const msg = impl.getMessage(scopeKey, messageId);
  if (!msg || msg.deleted) return null;
  msg.card = card;
  impl.update(msg);
  return msg;
}

module.exports = {
  sendMessage,
  findRetryMessage,
  updateCard,
  getMessage,
  listMessages,
  listMessagesAfterId,
  deleteScope,
  deleteMessage,
  flagMessage,
  onMessage,
  offMessage,
  waiterCount,
  onRead,
  offRead,
  onUpdate,
  offUpdate,
  toggleReaction,
  REACTIONS,
  STICKERS,
  markRead,
  listReads,
  unreadCount,
  deleteUserReads,
  getBackend,
};
