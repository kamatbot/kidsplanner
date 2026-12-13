"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const rootView = fs.readFileSync(
  path.join(root, "ios/FamETC/App/RootView.swift"),
  "utf8",
);
const today = fs.readFileSync(
  path.join(root, "ios/FamETC/Features/Today/TodayView.swift"),
  "utf8",
);

function structSource(source, name) {
  const start = source.indexOf(`private struct ${name}`);
  assert.ok(start >= 0, `${name} should exist`);
  const next = source.indexOf("\nprivate struct ", start + 1);
  return source.slice(start, next >= 0 ? next : source.length);
}

test("iPhone and iPad Today tabs route to the native Homework tab", () => {
  const routes = rootView.match(/TodayScreen\(onOpenHomework: \{ selection = \.homework \}, onOpenMeals:/g) ?? [];
  assert.equal(routes.length, 1, "one state-preserving Today screen routes to Homework at every size");
});

test("Today passes the homework route through School Day sections", () => {
  assert.match(today, /let onOpenHomework: \(\) -> Void/);
  assert.match(today, /init\(\s*onOpenHomework: @escaping \(\) -> Void = \{\},\s*onOpenMeals: @escaping \(\) -> Void = \{\},\s*onOpenCalendar: @escaping \(String\) -> Void = \{ _ in \}\s*\)/);
  assert.match(today, /TodayPendingHomeworkSection\(/);

  const hwSection = structSource(today, "TodayPendingHomeworkSection");
  assert.match(hwSection, /let onViewAll: \(\) -> Void/);
  assert.match(hwSection, /today\.homework\.viewAll/);
});

test("Today's full day action opens the Calendar tab on that day in Day mode", () => {
  assert.match(rootView, /onOpenCalendar: \{ day in\s+store\.pendingCalendarDayKey = day\s+store\.pendingCalendarMode = \.day\s+selection = \.calendar\s+\}/);
  assert.match(today, /onOpenFullDay: openFullDay/);
});

test("parent Today homework stays read-only while kid completion remains separate", () => {
  const hwSection = structSource(today, "TodayPendingHomeworkSection");
  assert.doesNotMatch(hwSection, /toggleHomeworkDone|setHomework\(/);
  assert.match(hwSection, /minHeight: 44/);
});
