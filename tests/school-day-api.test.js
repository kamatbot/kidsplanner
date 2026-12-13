"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

process.env.FAM_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "fametc-school-day-"));
process.env.DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString("hex");

const db = require("../lib/db");
const store = require("../lib/store");
const family = require("../lib/family");
const chat = require("../lib/chat");
const events = require("../lib/events");
const homework = require("../lib/homework");
const trips = require("../lib/trips");
const schoolApi = require("../lib/school-api");
const schoolFeeds = require("../lib/school-feeds");
const hermesThreads = require("../lib/hermes-threads");
const notificationOutbox = require("../lib/notification-outbox");

const chatRoutes = require("../lib/routes/chat");
const calendarRoutes = require("../lib/routes/calendar");
const homeworkRoutes = require("../lib/routes/homework");
const schoolRoutes = require("../lib/routes/school");
const tripsRoutes = require("../lib/routes/trips");

test.after(() => notificationOutbox.closeForTest());

let counter = 0;
function makeUser(label) {
  counter += 1;
  return store.createUser(`${label}-${counter}@example.com`, `${label} ${counter}`);
}

function userRole(user) {
  return (user && user.data && user.data.profile && user.data.profile.role) || "parent";
}

function kidIdForUser(req) {
  return req.user && req.user.data && req.user.data.kid && req.user.data.kid.kidId;
}

function familyFor(user) {
  return userRole(user) === "kid"
    ? family.familyForKidUser(user)
    : (family.familiesForUser(user.id)[0] || null);
}

function buildRoutes() {
  const routes = {};
  const register = (method) => (pattern, ...handlers) => {
    routes[`${method} ${pattern}`] = { method, handlers };
  };
  const app = {
    get: register("GET"),
    post: register("POST"),
    patch: register("PATCH"),
    put: register("PUT"),
    delete: register("DELETE"),
  };
  const pass = (req, res, next) => next();
  const requireAuth = (req, res, next) => (req.user ? next() : res.status(401).json({ error: "Not authenticated" }));
  const requireParent = (req, res, next) => (userRole(req.user) === "kid" ? res.status(403).json({ error: "Parents only." }) : next());
  const requireFamily = (req, res, next) => {
    const fam = familyFor(req.user);
    if (!fam) return res.status(404).json({ error: "No family." });
    req.family = fam;
    next();
  };
  const deps = {
    chat,
    events,
    homework,
    trips,
    store,
    family,
    schoolApi,
    schoolFeeds,
    schoolAccount: {
      hasAccount: () => false,
      encryptionAvailable: () => true,
      listKidMappings: () => [],
      getMoodleUserId: () => null,
    },
    moodleClient: {},
    actions: {},
    meals: { getState: () => ({ prefs: {}, menu: [] }) },
    gifs: {},
    notifications: {
      notifyChatMessage: async () => {},
      notifyChatBuzz: async () => {},
      notifyTripEvent: async () => {},
      notifyTripChatMessage: async () => {},
      notifyTripChatBuzz: async () => {},
      notifyWatchEvent: async () => {},
      syncWatchesSilently: async () => {},
      notifyWatchHomework: async () => {},
    },
    requireAuth,
    requireParent,
    requireFamily,
    userRole,
    kidIdForUser,
    friendlyDate: (d) => d,
    gifLimiter: pass,
    buzzLimiter: pass,
    authLimiter: pass,
  };
  chatRoutes(app, deps);
  calendarRoutes(app, deps);
  homeworkRoutes(app, deps);
  schoolRoutes(app, deps);
  tripsRoutes(app, deps);
  return routes;
}

function invoke(route, { user, body, params, query } = {}) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      set(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      once() {},
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; resolve(this); },
    };
    const req = {
      method: route.method,
      user: user || null,
      body: body || {},
      params: params || {},
      query: query || {},
      on() {},
    };
    let idx = -1;
    function next() {
      idx += 1;
      if (idx >= route.handlers.length) return;
      try {
        const maybePromise = route.handlers[idx](req, res, next);
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise.catch(reject);
        }
      } catch (err) {
        reject(err);
      }
    }
    next();
  });
}

function setupHousehold(label = "SchoolDay") {
  const mom = makeUser(`${label}-Mom`);
  const dad = makeUser(`${label}-Dad`);
  const fam = family.createFamily(mom.id, `${label} Family`);
  family.joinFamilyAsParent(fam.inviteCode, dad.id);
  const kidA = family.addKid(fam.id, mom.id, { name: "Leo", grade: "5" }).kid;
  const kidB = family.addKid(fam.id, mom.id, { name: "Mia", grade: "8" }).kid;
  const kidAUser = store.findOrCreateKidUser(fam.id, kidA.id, kidA.name);
  const kidBUser = store.findOrCreateKidUser(fam.id, kidB.id, kidB.name);
  return {
    mom,
    dad,
    kidA,
    kidB,
    kidAUser,
    kidBUser,
    fam: family.getFamily(fam.id),
  };
}

test("POST /api/chat/messages echoes clientMessageId only to sender without leaking on GET", async () => {
  const routes = buildRoutes();
  const { mom, dad } = setupHousehold("Echo");
  const clientMessageId = "optimistic-corr-123456";

  const posted = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "On my way", clientMessageId },
  });
  assert.equal(posted.statusCode, 200);
  assert.equal(posted.body.clientMessageId, clientMessageId);
  assert.equal(posted.body.message.clientMessageId, clientMessageId);

  const retry = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "On my way", clientMessageId },
  });
  assert.equal(retry.statusCode, 200);
  assert.equal(retry.body.message.id, posted.body.message.id);
  assert.equal(retry.body.clientMessageId, clientMessageId);
  assert.equal(retry.body.message.clientMessageId, clientMessageId);

  const listedForDad = await invoke(routes["GET /api/chat/messages"], { user: dad });
  const row = listedForDad.body.messages.find((m) => m.id === posted.body.message.id);
  assert.ok(row);
  assert.equal(row.clientMessageId, undefined);
});

test("chat replyTo validates target, stores encrypted at rest, and enforces retry fingerprint", async () => {
  const routes = buildRoutes();
  const { mom, dad, fam } = setupHousehold("Reply");
  const otherFam = setupHousehold("ReplyOther").fam;

  const secretSnippet = "Super secret reply snippet 98765";
  const targetRes = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: secretSnippet },
  });
  const targetId = targetRes.body.message.id;
  const momName = targetRes.body.message.senderName || "";
  const retryKey = "reply-retry-key-123456";
  const replyRes = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: {
      text: "I can!",
      replyTo: { messageId: targetId, senderName: "Mom", snippet: secretSnippet },
      clientMessageId: retryKey,
    },
  });
  assert.equal(replyRes.statusCode, 200);
  assert.deepEqual(replyRes.body.message.replyTo, {
    messageId: targetId,
    senderName: momName,
    snippet: secretSnippet,
  });

  // The quote comes from the stored target: a client can't spoof sender or words.
  const spoofRes = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: { text: "Sure", replyTo: { messageId: targetId, senderName: "Grandma", snippet: "I never said this" } },
  });
  assert.equal(spoofRes.statusCode, 200);
  assert.equal(spoofRes.body.message.replyTo.snippet, secretSnippet);
  assert.equal(spoofRes.body.message.replyTo.senderName, momName);

  if (chat.getBackend() === "sqlite") {
    const chatStore = require("../lib/chat-store");
    chatStore._checkpointForTest();
    const raw = fs.readFileSync(chatStore.DB_FILE);
    assert.equal(raw.includes(secretSnippet), false, "replyTo snippet must be encrypted at rest");
  }

  // Idempotent retry succeeds, altered replyTo conflicts
  const sameRetry = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: {
      text: "I can!",
      replyTo: { messageId: targetId, senderName: "Mom", snippet: secretSnippet },
      clientMessageId: retryKey,
    },
  });
  assert.equal(sameRetry.statusCode, 200);
  assert.equal(sameRetry.body.message.id, replyRes.body.message.id);

  const conflictRetry = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: {
      text: "I can!",
      replyTo: { messageId: targetId, senderName: "Mom", snippet: "Different snippet" },
      clientMessageId: retryKey,
    },
  });
  assert.equal(conflictRetry.statusCode, 409);

  // Empty reply-only message rejected
  const emptyReply = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: { text: "  ", replyTo: { messageId: targetId, senderName: "Mom", snippet: "x" } },
  });
  assert.equal(emptyReply.statusCode, 400);

  // Foreign message id rejected
  const foreignMsg = chat.sendMessage(otherFam.id, { senderType: "parent", senderId: otherFam.parentIds[0], text: "Foreign" }).message;
  const foreignReply = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: { text: "Reply", replyTo: { messageId: foreignMsg.id, senderName: "Other", snippet: "Foreign" } },
  });
  assert.equal(foreignReply.statusCode, 400);

  // Deleted target rejected
  await invoke(routes["DELETE /api/chat/messages/:id"], { user: mom, params: { id: targetId } });
  const deletedReply = await invoke(routes["POST /api/chat/messages"], {
    user: dad,
    body: { text: "Too late", replyTo: { messageId: targetId, senderName: "Mom", snippet: "gone" } },
  });
  assert.equal(deletedReply.statusCode, 400);

  const listed = await invoke(routes["GET /api/chat/messages"], { user: mom });
  const fetchedReply = listed.body.messages.find((m) => m.id === replyRes.body.message.id);
  assert.equal(fetchedReply.replyTo.snippet, secretSnippet);
  assert.equal(chat.getMessage(fam.id, targetId).deleted, true);
});

test("chat stickers allowlisted, allow sticker-only send, reject buzz, and fingerprint retries", async () => {
  const routes = buildRoutes();
  const { mom, kidAUser } = setupHousehold("Sticker");

  const allowlist = [
    "dancing-dino", "clever-fox", "joyful-panda", "happy-capybara",
    "pizza-slice", "lucky-frog", "space-rocket", "reading-bear", "soccer-ball",
  ];
  for (const id of allowlist) {
    const res = await invoke(routes["POST /api/chat/messages"], {
      user: kidAUser,
      body: { sticker: { id } },
    });
    assert.equal(res.statusCode, 200, `expected sticker ${id} to be accepted`);
    assert.deepEqual(res.body.message.sticker, { id });
  }

  const unknown = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { sticker: { id: "not-a-sticker" } },
  });
  assert.equal(unknown.statusCode, 400);

  const buzzSticker = await invoke(routes["POST /api/chat/buzz"], {
    user: mom,
    body: { text: "Urgent", sticker: { id: "dancing-dino" } },
  });
  assert.equal(buzzSticker.statusCode, 400);

  const retryKey = "sticker-retry-key-123456";
  const first = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { sticker: { id: "lucky-frog" }, clientMessageId: retryKey },
  });
  assert.equal(first.statusCode, 200);
  const conflict = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { sticker: { id: "space-rocket" }, clientMessageId: retryKey },
  });
  assert.equal(conflict.statusCode, 409);
});

test("chat structured cards validate ownership on POST and redact sibling homework on GET", async () => {
  const routes = buildRoutes();
  const { mom, kidA, kidB, kidAUser, kidBUser, fam } = setupHousehold("Cards");
  const other = setupHousehold("CardsOther");

  const familyEv = events.addEvent(fam.id, { title: "Family Dinner", date: "2026-10-14", createdBy: mom.id }).event;
  const kidBEv = events.addEvent(fam.id, { title: "Mia Piano", date: "2026-10-14", kidId: kidB.id, createdBy: mom.id }).event;
  const otherEv = events.addEvent(other.fam.id, { title: "Other Ev", date: "2026-10-14", createdBy: other.mom.id }).event;

  const hwA = homework.addHomework(fam.id, { kidId: kidA.id, title: "Leo Fractions", dueDate: "2026-10-15" }).homework;
  const hwB = homework.addHomework(fam.id, { kidId: kidB.id, title: "Mia Secret History Essay", dueDate: "2026-10-15" }).homework;
  const otherHw = homework.addHomework(other.fam.id, { kidId: other.kidA.id, title: "Other HW", dueDate: "2026-10-15" }).homework;

  // Kid A can share family-wide event and own homework
  const okEvent = await invoke(routes["POST /api/chat/messages"], {
    user: kidAUser,
    body: { text: "See you there", card: { type: "event", id: familyEv.id } },
  });
  assert.equal(okEvent.statusCode, 200);
  assert.deepEqual(okEvent.body.message.card, { type: "event", id: familyEv.id, title: "Family Dinner" });

  const okHw = await invoke(routes["POST /api/chat/messages"], {
    user: kidAUser,
    body: { text: "Need help", card: { type: "homework", id: hwA.id } },
  });
  assert.equal(okHw.statusCode, 200);

  // Kid A cannot share sibling's event or sibling's homework or foreign family's items
  assert.equal((await invoke(routes["POST /api/chat/messages"], {
    user: kidAUser,
    body: { text: "Mia event", card: { type: "event", id: kidBEv.id } },
  })).statusCode, 403);
  assert.equal((await invoke(routes["POST /api/chat/messages"], {
    user: kidAUser,
    body: { text: "Mia hw", card: { type: "homework", id: hwB.id } },
  })).statusCode, 403);
  assert.equal((await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "Other ev", card: { type: "event", id: otherEv.id } },
  })).statusCode, 404);
  assert.equal((await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "Other hw", card: { type: "homework", id: otherHw.id } },
  })).statusCode, 404);

  // School-feed events (web id "school-<sub>-<uid>") aren't family events but stay shareable.
  const feedShare = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "Assembly", card: { type: "event", id: "school-sub1-uid9", title: "Whole school assembly" } },
  });
  assert.equal(feedShare.statusCode, 200);
  assert.deepEqual(feedShare.body.message.card, { type: "event", id: "school-sub1-uid9", title: "Whole school assembly" });

  // Parent shares Mia's homework card
  const parentSharedHwB = await invoke(routes["POST /api/chat/messages"], {
    user: mom,
    body: { text: "Reminder", card: { type: "homework", id: hwB.id } },
  });
  assert.equal(parentSharedHwB.statusCode, 200);
  assert.equal(parentSharedHwB.body.message.card.title, "Mia Secret History Essay");

  // Sibling Kid A reading GET /api/chat/messages sees neutralized private card
  const kidAList = await invoke(routes["GET /api/chat/messages"], { user: kidAUser });
  const redactedCardMsg = kidAList.body.messages.find((m) => m.id === parentSharedHwB.body.message.id);
  assert.deepEqual(redactedCardMsg.card, {
    type: "homework",
    id: hwB.id,
    private: true,
    title: "Private assignment",
  });
  // Own homework card stays intact for Kid A
  const ownCardMsg = kidAList.body.messages.find((m) => m.id === okHw.body.message.id);
  assert.equal(ownCardMsg.card.title, "Leo Fractions");
  assert.equal(ownCardMsg.card.private, undefined);

  // Owning kid B and Parent Mom see full title for hwB
  const kidBList = await invoke(routes["GET /api/chat/messages"], { user: kidBUser });
  assert.equal(kidBList.body.messages.find((m) => m.id === parentSharedHwB.body.message.id).card.title, "Mia Secret History Essay");
  const momList = await invoke(routes["GET /api/chat/messages"], { user: mom });
  assert.equal(momList.body.messages.find((m) => m.id === parentSharedHwB.body.message.id).card.title, "Mia Secret History Essay");
});

test("GET /api/chat/rooms returns accurate unreadCount across Family, Cuety, and Trip rooms", async () => {
  const routes = buildRoutes();
  const { mom, dad, fam } = setupHousehold("Rooms");
  const trip = trips.createTrip(mom.id, fam.id, {
    name: "Chiang Mai", destination: "Chiang Mai", startDate: "2026-12-01", endDate: "2026-12-04",
  }).trip;
  trips.joinByCode(trip.inviteCode, dad.id);

  // Mom sends 2 family messages, 1 trip message; Cuety posts 1 nudge to Dad
  const famM1 = (await invoke(routes["POST /api/chat/messages"], { user: mom, body: { text: "Fam 1" } })).body.message;
  const famM2 = (await invoke(routes["POST /api/chat/messages"], { user: mom, body: { text: "Fam 2" } })).body.message;
  const tripM1 = (await invoke(routes["POST /api/trips/:tripId/chat/messages"], {
    user: mom, params: { tripId: trip.id }, body: { text: "Packed?" },
  })).body.message;
  const cuetyMsg = hermesThreads.postNudge(fam, {
    userId: dad.id,
    nudgeKey: "home-parent:2026-10-14",
    text: "Homework due tomorrow",
    card: { kind: "home-parent", actions: [{ id: "open-homework", label: "Open homework", style: "primary" }] },
  }).message;
  assert.ok(cuetyMsg, "expected Cuety nudge message to be created");

  // Mom's own messages are not unread for Mom
  const momRooms = (await invoke(routes["GET /api/chat/rooms"], { user: mom })).body;
  assert.equal(momRooms.find((r) => r.roomId === "family").unreadCount, 0);
  assert.equal(momRooms.find((r) => r.roomId === "hermes").unreadCount, 0);
  assert.equal(momRooms.find((r) => r.roomId === `trip:${trip.id}`).unreadCount, 0);

  // Dad sees 2 family unread, 1 Cuety unread, 1 trip unread
  const dadRoomsBefore = (await invoke(routes["GET /api/chat/rooms"], { user: dad })).body;
  assert.equal(dadRoomsBefore.find((r) => r.roomId === "family").unreadCount, 2);
  assert.equal(dadRoomsBefore.find((r) => r.roomId === "hermes").unreadCount, 1);
  assert.equal(dadRoomsBefore.find((r) => r.roomId === `trip:${trip.id}`).unreadCount, 1);

  // Mark first family message read -> 1 remaining
  await invoke(routes["POST /api/chat/read"], { user: dad, body: { messageId: famM1.id } });
  const dadRoomsMid = (await invoke(routes["GET /api/chat/rooms"], { user: dad })).body;
  assert.equal(dadRoomsMid.find((r) => r.roomId === "family").unreadCount, 1);

  // Mark remaining family, Cuety, and Trip rooms read -> 0 everywhere
  await invoke(routes["POST /api/chat/read"], { user: dad, body: { messageId: famM2.id } });
  await invoke(routes["POST /api/chat/read"], { user: dad, body: { roomId: "hermes", messageId: cuetyMsg.id } });
  await invoke(routes["POST /api/trips/:tripId/chat/read"], {
    user: dad, params: { tripId: trip.id }, body: { messageId: tripM1.id },
  });
  const dadRoomsAfter = (await invoke(routes["GET /api/chat/rooms"], { user: dad })).body;
  assert.equal(dadRoomsAfter.find((r) => r.roomId === "family").unreadCount, 0);
  assert.equal(dadRoomsAfter.find((r) => r.roomId === "hermes").unreadCount, 0);
  assert.equal(dadRoomsAfter.find((r) => r.roomId === `trip:${trip.id}`).unreadCount, 0);
});

test("calendar location is trimmed, bounded, encrypted at rest, and pickup claim/release is atomic", async () => {
  const routes = buildRoutes();
  const { mom, dad, kidAUser, fam } = setupHousehold("Pickup");

  const longLoc = `  ${"A".repeat(150)}  `;
  const created = await invoke(routes["POST /api/calendar/events"], {
    user: mom,
    body: { title: "Football training", date: "2026-10-14", time: "16:30", location: longLoc, silent: true },
  });
  assert.equal(created.statusCode, 200);
  assert.equal(created.body.event.location.length, 120);

  const secretLocation = "Secret North Gate Pitch 77";
  const patched = await invoke(routes["PATCH /api/calendar/events/:id"], {
    user: mom,
    params: { id: created.body.event.id },
    body: { location: `  ${secretLocation}  ` },
  });
  assert.equal(patched.statusCode, 200);
  assert.equal(patched.body.event.location, secretLocation);

  db.flushSync();
  const rawDb = fs.readFileSync(path.join(process.env.FAM_DATA_DIR, "db.json"), "utf8");
  assert.equal(rawDb.includes(secretLocation), false, "event location must be encrypted at rest");

  const evId = created.body.event.id;

  // Kid gets 403
  const kidAttempt = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: kidAUser,
    params: { id: evId },
    body: { action: "claim" },
  });
  assert.equal(kidAttempt.statusCode, 403);

  // Mom claims pickup -> 200 + single chat announcement with event card
  const beforeMsgs = chat.listMessages(fam.id).length;
  const claimMom = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: mom,
    params: { id: evId },
    body: { action: "claim" },
  });
  assert.equal(claimMom.statusCode, 200);
  assert.equal(claimMom.body.event.driverMemberId, mom.id);
  const afterClaimMsgs = chat.listMessages(fam.id);
  assert.equal(afterClaimMsgs.length, beforeMsgs + 1);
  assert.deepEqual(afterClaimMsgs.at(-1).card, { type: "event", id: evId, title: "Football training" });

  // Mom idempotent re-claim -> 200, no duplicate chat message
  const reclaimMom = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: mom,
    params: { id: evId },
    body: { action: "claim" },
  });
  assert.equal(reclaimMom.statusCode, 200);
  assert.equal(reclaimMom.body.event.driverMemberId, mom.id);
  assert.equal(chat.listMessages(fam.id).length, beforeMsgs + 1);

  // Dad tries to claim while Mom holds it -> 409
  const claimDadConflict = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: dad,
    params: { id: evId },
    body: { action: "claim" },
  });
  assert.equal(claimDadConflict.statusCode, 409);
  assert.equal(claimDadConflict.body.error, "Pickup already claimed.");
  assert.equal(claimDadConflict.body.event.driverMemberId, mom.id);

  // Dad tries to release Mom's claim -> 409
  const releaseDadConflict = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: dad,
    params: { id: evId },
    body: { action: "release" },
  });
  assert.equal(releaseDadConflict.statusCode, 409);

  // Mom releases -> 200, driverMemberId null, single chat update
  const releaseMom = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: mom,
    params: { id: evId },
    body: { action: "release" },
  });
  assert.equal(releaseMom.statusCode, 200);
  assert.equal(releaseMom.body.event.driverMemberId, null);
  assert.equal(chat.listMessages(fam.id).length, beforeMsgs + 2);
  assert.deepEqual(chat.listMessages(fam.id).at(-1).card, { type: "event", id: evId, title: "Football training" });

  // Dad can now claim -> 200
  const claimDad = await invoke(routes["POST /api/calendar/events/:id/pickup"], {
    user: dad,
    params: { id: evId },
    body: { action: "claim" },
  });
  assert.equal(claimDad.statusCode, 200);
  assert.equal(claimDad.body.event.driverMemberId, dad.id);
});

test("GET /api/school/summary is child-safe and parent endpoints remain 403 for kids", async () => {
  const routes = buildRoutes();
  const { mom, kidA, kidB, kidAUser, fam } = setupHousehold("SchoolSummary");

  const secretCodeA = "aaaaaaaaaaaaaaaaaaaaaa";
  const secretCodeB = "bbbbbbbbbbbbbbbbbbbbbb";
  schoolApi.saveConnection(fam.id, mom.id, kidA.id, {
    homeworkUrl: `https://bangkok.learn.nae.school/local/sta/api/childhomework.php?code=${secretCodeA}&format=json`,
    timetableUrl: `https://bangkok.learn.nae.school/local/sta/api/childtimetable.php?code=${secretCodeA}&format=json`,
  });
  schoolApi.saveConnection(fam.id, mom.id, kidB.id, {
    homeworkUrl: `https://bangkok.learn.nae.school/local/sta/api/childhomework.php?code=${secretCodeB}&format=json`,
    timetableUrl: `https://bangkok.learn.nae.school/local/sta/api/childtimetable.php?code=${secretCodeB}&format=json`,
  });

  schoolFeeds.subscribe(fam.id, { kidId: kidA.id, feedId: "sta-whole-school" });
  schoolFeeds.subscribe(fam.id, {
    kidId: kidB.id,
    customUrl: "https://example.com/private-secret-calendar-token.ics",
    customName: "Mia Swim",
  });

  // Parent gets both kids with counts and subscribed calendar names, zero secrets
  const parentRes = await invoke(routes["GET /api/school/summary"], { user: mom });
  assert.equal(parentRes.statusCode, 200);
  assert.equal(parentRes.body.children.length, 2);
  const pKidA = parentRes.body.children.find((c) => c.kidId === kidA.id);
  const pKidB = parentRes.body.children.find((c) => c.kidId === kidB.id);
  assert.equal(pKidA.connected, true);
  assert.equal(pKidA.status, "pending");
  assert.equal("lastSuccessAt" in pKidA, true);
  assert.deepEqual(pKidA.counts, { homework: 0, timetable: 0 });
  assert.deepEqual(pKidA.calendars, ["STA Whole School"]);
  assert.deepEqual(pKidB.calendars, ["Mia Swim"]);
  assert.deepEqual(parentRes.body.calendars, ["STA Whole School", "Mia Swim"]);
  const parentSerialized = JSON.stringify(parentRes.body);
  assert.equal(parentSerialized.includes(secretCodeA), false);
  assert.equal(parentSerialized.includes("private-secret-calendar-token"), false);
  assert.equal(parentSerialized.includes(fam.inviteCode), false);

  // Kid A gets ONLY Kid A's non-secret status and calendars
  const kidRes = await invoke(routes["GET /api/school/summary"], { user: kidAUser });
  assert.equal(kidRes.statusCode, 200);
  assert.equal(kidRes.body.children.length, 1);
  assert.equal(kidRes.body.children[0].kidId, kidA.id);
  assert.equal(kidRes.body.children[0].connected, true);
  assert.equal(kidRes.body.children[0].status, "pending");
  assert.equal("lastSuccessAt" in kidRes.body.children[0], true);
  assert.equal(kidRes.body.children[0].counts, undefined);
  assert.deepEqual(kidRes.body.children[0].calendars, ["STA Whole School"]);
  assert.deepEqual(kidRes.body.calendars, ["STA Whole School"]);
  const kidSerialized = JSON.stringify(kidRes.body);
  assert.equal(kidSerialized.includes(kidB.id), false);
  assert.equal(kidSerialized.includes("Mia Swim"), false);
  assert.equal(kidSerialized.includes(secretCodeA), false);
  assert.equal(kidSerialized.includes(secretCodeB), false);
  assert.equal(kidSerialized.includes("private-secret-calendar-token"), false);
  assert.equal(kidSerialized.includes(fam.inviteCode), false);

  // Parent-only school endpoints still reject kids with 403
  assert.equal((await invoke(routes["GET /api/school/status"], { user: kidAUser })).statusCode, 403);
  assert.equal((await invoke(routes["POST /api/school/feeds"], { user: kidAUser, body: {} })).statusCode, 403);
});

test("homework role boundary rejects parent status/checklist edits with 403", async () => {
  const routes = buildRoutes();
  const { mom, kidA, fam } = setupHousehold("HWBoundary");
  const hw = homework.addHomework(fam.id, { kidId: kidA.id, title: "Reading", dueDate: "2026-10-16" }).homework;

  const statusAttempt = await invoke(routes["PATCH /api/homework/:id"], {
    user: mom,
    params: { id: hw.id },
    body: { status: "done" },
  });
  assert.equal(statusAttempt.statusCode, 403);

  const checklistAttempt = await invoke(routes["PATCH /api/homework/:id"], {
    user: mom,
    params: { id: hw.id },
    body: { checklist: [{ text: "Step 1", done: true }] },
  });
  assert.equal(checklistAttempt.statusCode, 403);
});
