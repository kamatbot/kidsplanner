"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const {
  createChatSendQueue,
  STICKERS,
  QUICK_REACTIONS,
  isEligibleCalendarText,
} = require("../public/js/school-day-chat.js");
const schoolModule = require("../public/js/school-day-school.js");

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test("3 rapid sends preserve order, capture immutable context, and clear only consumed draft generation", async () => {
  let ctx = { userId: "u_mom", familyId: "fam_1", role: "parent" };
  let idSeq = 0;
  let clock = 1000;
  const sentOrder = [];
  const gates = [deferred(), deferred(), deferred()];

  const queue = createChatSendQueue({
    getContext: () => ctx,
    generateId: () => `cid_rapid_${++idSeq}_${"x".repeat(12)}`,
    now: () => (clock += 10),
    transport: async (job) => {
      const idx = sentOrder.length;
      sentOrder.push(job);
      await gates[idx].promise;
      return {
        clientMessageId: job.clientMessageId,
        message: {
          id: `srv_${idx + 1}`,
          text: job.payload.text,
          clientMessageId: job.clientMessageId,
          createdAt: `2026-10-14T12:00:0${idx + 1}.000Z`,
        },
      };
    },
  });

  // Draft 1
  const g1 = queue.setDraft("family", "First");
  const r1 = queue.enqueue({ roomId: "family", text: "First", draftGen: g1 });
  // Draft 2
  const g2 = queue.setDraft("family", "Second");
  const r2 = queue.enqueue({ roomId: "family", text: "Second", draftGen: g2 });
  // Draft 3 + user starts typing Draft 4 before #1 finishes
  const g3 = queue.setDraft("family", "Third");
  const r3 = queue.enqueue({ roomId: "family", text: "Third", draftGen: g3 });
  queue.setDraft("family", "Typing fourth while sending");

  assert.equal(r1.ok && r2.ok && r3.ok, true);
  assert.equal(queue.getDraft("family"), "Typing fourth while sending");
  assert.equal(queue.getOptimistic("family").length, 3);
  assert.deepEqual(
    queue.getOptimistic("family").map((m) => m.status),
    ["sending", "sending", "sending"]
  );

  // Only #1 should have entered transport so far (sequential per room)
  await Promise.resolve();
  assert.equal(sentOrder.length, 1);
  assert.equal(sentOrder[0].payload.text, "First");
  assert.deepEqual(sentOrder[0].expectedContext, { userId: "u_mom", familyId: "fam_1", role: "parent" });

  gates[0].resolve();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(sentOrder.length, 2);
  assert.equal(sentOrder[1].payload.text, "Second");

  gates[1].resolve();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(sentOrder.length, 3);
  assert.equal(sentOrder[2].payload.text, "Third");

  gates[2].resolve();
  await queue.flush("family");

  assert.equal(queue.getOptimistic("family").length, 0);
  assert.deepEqual(
    queue.getMessages("family").map((m) => [m.id, m.text]),
    [["srv_1", "First"], ["srv_2", "Second"], ["srv_3", "Third"]]
  );
  // Newer draft typed while in flight was never cleared
  assert.equal(queue.getDraft("family"), "Typing fourth while sending");
});

test("delayed POST behind earlier poll deduplicates cleanly by id and clientMessageId", async () => {
  let idSeq = 0;
  const postGate = deferred();

  const queue = createChatSendQueue({
    getContext: () => ({ userId: "u_dad", familyId: "fam_1", role: "parent" }),
    generateId: () => `cid_race_${++idSeq}_${"y".repeat(12)}`,
    transport: async (job) => {
      await postGate.promise;
      return {
        clientMessageId: job.clientMessageId,
        message: {
          id: "m_server_100",
          text: job.payload.text,
          createdAt: "2026-10-14T14:00:00.000Z",
        },
      };
    },
  });

  const sent = queue.enqueue({ roomId: "family", text: "Grabbing Leo now" });
  assert.equal(sent.ok, true);

  // Poll arrives BEFORE POST resolves (GET response never exposes clientMessageId)
  queue.mergePollMessages("family", [
    { id: "m_server_100", text: "Grabbing Leo now", createdAt: "2026-10-14T14:00:00.000Z" },
  ]);

  // Now delayed POST resolves with authoritative id + echoed clientMessageId
  postGate.resolve();
  await queue.flush("family");

  const msgs = queue.getMessages("family");
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].id, "m_server_100");
  assert.equal(queue.getOptimistic("family").length, 0);

  // A subsequent poll carrying the same id must remain deduplicated
  queue.mergePollMessages("family", [
    { id: "m_server_100", text: "Grabbing Leo now", createdAt: "2026-10-14T14:00:00.000Z" },
  ]);
  assert.equal(queue.getMessages("family").length, 1);
});

test("two identical text sends remain distinct and never match by text or timing", async () => {
  let idSeq = 0;
  let serverSeq = 0;
  const gates = [deferred(), deferred()];

  const queue = createChatSendQueue({
    getContext: () => ({ userId: "u_mom", familyId: "fam_1", role: "parent" }),
    generateId: () => `cid_dup_${++idSeq}_${"z".repeat(12)}`,
    transport: async (job) => {
      const idx = serverSeq++;
      await gates[idx].promise;
      return {
        clientMessageId: job.clientMessageId,
        message: {
          id: `m_identical_${idx + 1}`,
          text: job.payload.text,
          createdAt: "2026-10-14T15:00:00.000Z",
        },
      };
    },
  });

  const a = queue.enqueue({ roomId: "family", text: "On my way" });
  const b = queue.enqueue({ roomId: "family", text: "On my way" });
  assert.notEqual(a.clientMessageId, b.clientMessageId);
  assert.equal(queue.getOptimistic("family").length, 2);

  // Poll delivers first message while second is still queued/in-flight
  queue.mergePollMessages("family", [
    { id: "m_identical_1", text: "On my way", createdAt: "2026-10-14T15:00:00.000Z" },
  ]);

  gates[0].resolve();
  await new Promise((r) => setTimeout(r, 0));
  gates[1].resolve();
  await queue.flush("family");

  const finalMsgs = queue.getMessages("family");
  assert.equal(finalMsgs.length, 2);
  assert.deepEqual(finalMsgs.map((m) => m.id), ["m_identical_1", "m_identical_2"]);
  assert.deepEqual(finalMsgs.map((m) => m.text), ["On my way", "On my way"]);
});

test("failed middle send marks only that bubble failed and isolated retry preserves current draft", async () => {
  let idSeq = 0;
  let failMiddleOnce = true;
  const seenAttempts = [];

  const queue = createChatSendQueue({
    getContext: () => ({ userId: "u_mom", familyId: "fam_1", role: "parent" }),
    generateId: () => `cid_mid_${++idSeq}_${"m".repeat(12)}`,
    transport: async (job) => {
      seenAttempts.push({ cid: job.clientMessageId, text: job.payload.text });
      if (job.payload.text === "Middle" && failMiddleOnce) {
        failMiddleOnce = false;
        const err = new Error("Network offline");
        err.status = 503;
        throw err;
      }
      return {
        clientMessageId: job.clientMessageId,
        message: {
          id: `srv_${job.payload.text.toLowerCase()}`,
          text: job.payload.text,
          createdAt: `2026-10-14T16:00:0${seenAttempts.length}.000Z`,
        },
      };
    },
  });

  const s1 = queue.enqueue({ roomId: "family", text: "First" });
  const s2 = queue.enqueue({ roomId: "family", text: "Middle" });
  const s3 = queue.enqueue({ roomId: "family", text: "Third" });
  await queue.flush("family");

  // Only s2 failed; s1 and s3 succeeded
  const optAfterFail = queue.getOptimistic("family");
  assert.equal(optAfterFail.length, 1);
  assert.equal(optAfterFail[0].clientMessageId, s2.clientMessageId);
  assert.equal(optAfterFail[0].status, "failed");
  assert.deepEqual(
    queue.getMessages("family").filter((m) => !m.optimistic).map((m) => m.id),
    ["srv_first", "srv_third"]
  );

  // User types a new draft in family and another draft in a trip room
  queue.setDraft("family", "Unsent current draft");
  queue.setDraft("trip:t1", "Trip packing note");

  // Retry ONLY the failed middle bubble
  const retryRes = queue.retry("family", s2.clientMessageId);
  assert.equal(retryRes.ok, true);
  assert.equal(retryRes.clientMessageId, s2.clientMessageId);
  await queue.flush("family");

  assert.equal(queue.getOptimistic("family").length, 0);
  assert.equal(queue.getDraft("family"), "Unsent current draft");
  assert.equal(queue.getDraft("trip:t1"), "Trip packing note");
  const middleAttempts = seenAttempts.filter((a) => a.text === "Middle");
  assert.equal(middleAttempts.length, 2);
  assert.equal(middleAttempts[0].cid, middleAttempts[1].cid);
  assert.ok(queue.getMessages("family").some((m) => m.id === "srv_middle"));
  void s1;
  void s3;
});

test("409 context mismatch aborts queue and wipes all rooms, drafts, and quotes", async () => {
  let idSeq = 0;
  const events = [];

  const queue = createChatSendQueue({
    getContext: () => ({ userId: "u_mom", familyId: "fam_1", role: "parent" }),
    generateId: () => `cid_409_${++idSeq}_${"c".repeat(12)}`,
    onUpdate: (roomId, kind) => events.push({ roomId, kind }),
    transport: async () => {
      const err = new Error("Account changed. Cancel this draft and start again.");
      err.status = 409;
      throw err;
    },
  });

  queue.setDraft("trip:t1", "Trip draft");
  queue.setReplyTo("trip:t1", { messageId: "m_trip_1", senderName: "Sam", snippet: "Check-in at 3" });
  queue.setReplyTo("family", { messageId: "m_fam_1", senderName: "Dad", snippet: "Who has Leo?" });
  queue.enqueue({ roomId: "family", text: "I do!" });
  queue.enqueue({ roomId: "family", text: "Leaving now" });
  await queue.flush("family");

  assert.ok(events.some((e) => e.kind === "context_abort"));
  assert.ok(events.some((e) => e.kind === "wipe"));
  assert.equal(queue.getMessages("family").length, 0);
  assert.equal(queue.getOptimistic("family").length, 0);
  assert.equal(queue.getDraft("family"), "");
  assert.equal(queue.getReplyTo("family"), null);
  assert.equal(queue.getDraft("trip:t1"), "");
  assert.equal(queue.getReplyTo("trip:t1"), null);
});

test("logout wipe aborts in-flight requests, clears all state, and ignores late transport responses", async () => {
  let ctx = { userId: "u_mom", familyId: "fam_1", role: "parent" };
  let idSeq = 0;
  const inFlight = deferred();
  let observedSignalAborted = false;

  const queue = createChatSendQueue({
    getContext: () => ctx,
    generateId: () => `cid_out_${++idSeq}_${"l".repeat(12)}`,
    transport: async (job, { signal }) => {
      if (signal) {
        signal.addEventListener("abort", () => {
          observedSignalAborted = true;
        });
      }
      await inFlight.promise;
      return {
        clientMessageId: job.clientMessageId,
        message: { id: "srv_late", text: job.payload.text, createdAt: "2026-10-14T18:00:00.000Z" },
      };
    },
  });

  queue.mergePollMessages("family", [{ id: "m_existing", text: "Existing", createdAt: "2026-10-14T17:00:00.000Z" }]);
  queue.setDraft("family", "Unsent family draft");
  queue.setDraft("hermes", "Question for Cuety");
  queue.setReplyTo("family", { messageId: "m_existing", senderName: "Dad", snippet: "Existing" });
  queue.enqueue({ roomId: "family", text: "In flight message" });

  // Logout wipes everything
  ctx = null;
  queue.wipeAll("logout");

  assert.equal(observedSignalAborted, true);
  assert.equal(queue.getMessages("family").length, 0);
  assert.equal(queue.getOptimistic("family").length, 0);
  assert.equal(queue.getDraft("family"), "");
  assert.equal(queue.getDraft("hermes"), "");
  assert.equal(queue.getReplyTo("family"), null);

  // Even if the old transport promise resolves afterwards, nothing enters state
  inFlight.resolve();
  await queue.flush();
  assert.equal(queue.getMessages("family").length, 0);
  assert.equal(queue.getOptimistic("family").length, 0);
});

test("School Day chat stickers, reactions, calendar-eligibility, and school feed validation helpers", () => {
  assert.equal(STICKERS.length, 9);
  assert.equal(QUICK_REACTIONS.length, 6);
  assert.deepEqual(
    QUICK_REACTIONS.map((r) => r.key),
    ["heart", "laugh", "wow", "party", "fire", "thumbsup"]
  );

  assert.equal(isEligibleCalendarText({ id: "m_1", text: "Swim gala Friday 4pm" }), true);
  assert.equal(isEligibleCalendarText({ id: "m_1", text: "Swim gala", card: { type: "event", id: "e1" } }), false);
  assert.equal(isEligibleCalendarText({ id: "m_1", text: "Trip dinner", roomId: "trip:t1" }), false);
  assert.equal(isEligibleCalendarText({ id: "m_1", text: "Deleted", deleted: true }), false);

  const validCode = "AbCdEfGh1234567890";
  const good = schoolModule.validateFeedPair(
    `https://bangkok.learn.nae.school/local/sta/api/childhomework.php?code=${validCode}&format=json`,
    `https://bangkok.learn.nae.school/local/sta/api/childtimetable.php?code=${validCode}&format=json`
  );
  assert.equal(good.ok, true);

  const mismatched = schoolModule.validateFeedPair(
    `https://bangkok.learn.nae.school/local/sta/api/childhomework.php?code=${validCode}&format=json`,
    `https://bangkok.learn.nae.school/local/sta/api/childtimetable.php?code=DifferentChild123456&format=json`
  );
  assert.equal(mismatched.ok, false);
  assert.match(mismatched.generalHint, /different children/i);
  assert.ok(mismatched.homeworkHint.length > 0);
  assert.ok(mismatched.timetableHint.length > 0);

  const swapped = schoolModule.validateFeedPair(
    `https://bangkok.learn.nae.school/local/sta/api/childtimetable.php?code=${validCode}`,
    `https://bangkok.learn.nae.school/local/sta/api/childhomework.php?code=${validCode}`
  );
  assert.equal(swapped.ok, false);
  assert.match(swapped.homeworkHint, /Homework \(childhomework\.php\)/);
  assert.match(swapped.timetableHint, /Timetable \(childtimetable\.php\)/);
});

test("school-day-school.js and school-day-chat.js compile cleanly alongside app.js without global lexical clashes", () => {
  const root = path.join(__dirname, "..", "public", "js");
  const scripts = ["util.js", "auth.js", "school.js", "school-day-school.js", "school-day-chat.js", "app.js"];
  const combined = scripts.map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n;\n");
  assert.doesNotThrow(() => new vm.Script(combined, { filename: "combined-school-chat.js" }));
});
