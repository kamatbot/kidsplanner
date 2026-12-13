"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const today = fs.readFileSync(
  path.join(root, "ios/FamETC/Features/Today/TodayView.swift"),
  "utf8",
);
const homework = fs.readFileSync(
  path.join(root, "ios/FamETC/App/PlaceholderScreens.swift"),
  "utf8",
);

function structSource(source, name) {
  const start = source.indexOf(`private struct ${name}`);
  assert.ok(start >= 0, `${name} should exist`);
  const next = source.indexOf("\nprivate struct ", start + 1);
  return source.slice(start, next >= 0 ? next : source.length);
}

test("Today homework preview opens detail without letting parents toggle completion", () => {
  const section = structSource(today, "TodayPendingHomeworkSection");
  assert.doesNotMatch(section, /toggleHomeworkDone|setHomework\(/);
  assert.match(section, /onOpenItem\(item\)/);
});

test("parent homework rows and details are read-only", () => {
  const appStore = fs.readFileSync(path.join(root, "ios/FamETC/Domain/AppStore.swift"), "utf8");
  assert.match(homework, /canMutate:\s*store\.canChangeHomeworkProgress\(item\)/);
  assert.match(appStore, /func canChangeHomeworkProgress\(_ item: HomeworkItem\) -> Bool/);
  assert.match(appStore, /guard me\?\.role == "kid", let ownKidId = me\?\.kidId else \{ return false \}/);
  assert.match(homework, /if canMutate, let onToggle/);
  assert.match(homework, /if canMutate \{\s*if !item\.isDone \{ helpMeStartButton \}\s*assignmentActions\s*\}/);
  assert.match(homework, /if canMutate \{\s*Button\(action: onToggle\)/);
  assert.match(homework, /if canMutate \{\s*Button\(role: \.destructive/);
});
