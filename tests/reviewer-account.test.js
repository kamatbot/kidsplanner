"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

// Run in isolated data dir
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fametc-reviewer-test-"));
process.env.FAM_DATA_DIR = tmpDir;
const CODE = "TESTA-CDE23";
process.env.FAM_APP_REVIEW_CODE = CODE;

const reviewerAccount = require("../lib/reviewer-account");
const store = require("../lib/store");
const family = require("../lib/family");
const events = require("../lib/events");
const chat = require("../lib/chat");
const backupCodes = require("../lib/backup-codes");
const db = require("../lib/db");

test("reviewer account seeding creates complete demo family", (t) => {
  const result = reviewerAccount.ensureReviewerAccount();
  assert.equal(result.userId, "u_apple_review");
  assert.equal(result.email, "apple-review@fametc.com");
  assert.equal(result.familyName, "The Morgan Family");
  assert.equal(result.backupCodeConfigured, true);
  assert.equal(result.kids.length, 2);
  assert.equal(result.kids[0].name, "Leo");
  assert.equal(result.kids[1].name, "Maya");

  // User checks
  const user = store.getUser("u_apple_review");
  assert.ok(user);
  assert.equal(user.isAppReviewer, true);
  assert.equal(user.billing?.status, "grandfathered");
  assert.equal(user.data?.profile?.role, "parent");

  // Family checks
  const fam = family.getFamily(result.familyId);
  assert.ok(fam);
  assert.ok(fam.parentIds.includes("u_apple_review"));
  assert.equal(fam.kids.length, 2);

  // Calendar events check
  // Inspect the fixed demo fixture window, independent of the wall clock.
  const famEvents = events.listEvents(result.familyId, { from: "2026-09-01", to: "2026-09-30" });
  assert.ok(famEvents.length >= 4, "Should have seeded multiple calendar events");
  const titles = famEvents.map((e) => e.title);
  assert.ok(titles.some((t) => t.includes("Soccer Practice")));
  assert.ok(titles.some((t) => t.includes("Piano Lesson")));

  // Chat messages check
  const msgs = chat.listMessages(result.familyId, { limit: 10 });
  assert.ok(msgs.length >= 3, "Should have seeded multiple chat messages");

  // Backup codes matching check
  assert.ok(user.backupCodes);
  assert.equal(user.backupCodes.codes.length, 1);
  // Case-insensitive / formatting tolerance check
  for (const typed of [CODE, CODE.toLowerCase(), CODE.replace("-", ""), CODE.replace("-", " ")]) {
    assert.equal(backupCodes.matchIndex(user.backupCodes, typed), 0, typed);
  }

  // Re-running ensureReviewerAccount is idempotent
  const secondResult = reviewerAccount.ensureReviewerAccount();
  assert.equal(secondResult.userId, "u_apple_review");
  assert.equal(secondResult.familyId, result.familyId);
  assert.equal(secondResult.kids.length, 2);
});

test("the review code comes only from FAM_APP_REVIEW_CODE, and changing it retires the old one", () => {
  const codes = () => store.getUser("u_apple_review").backupCodes;
  process.env.FAM_APP_REVIEW_CODE = "TESTB-FGH45";
  assert.equal(reviewerAccount.ensureReviewerAccount().backupCodeConfigured, true);
  assert.equal(backupCodes.matchIndex(codes(), "TESTB-FGH45"), 0);
  assert.equal(backupCodes.matchIndex(codes(), CODE), -1);

  for (const unset of [undefined, "", "   ", "SHORT"]) {
    if (unset === undefined) delete process.env.FAM_APP_REVIEW_CODE;
    else process.env.FAM_APP_REVIEW_CODE = unset;
    assert.equal(reviewerAccount.ensureReviewerAccount().backupCodeConfigured, false);
    assert.deepEqual(codes().codes, []);
    assert.equal(backupCodes.matchIndex(codes(), "TESTB-FGH45"), -1);
  }
});

test.after(() => {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (e) {}
});
