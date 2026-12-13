"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const calendar = require("../public/js/school-day-calendar.js");
const cssSource = fs.readFileSync(path.join(__dirname, "..", "public", "css", "school-day-calendar.css"), "utf8");
const jsSource = fs.readFileSync(path.join(__dirname, "..", "public", "js", "school-day-calendar.js"), "utf8");

test("civil date math handles leap years, month-end clamping, and year boundaries", () => {
  // Month-end clamping: Jan 31 -> Feb 28 (non-leap) and Feb 29 (leap)
  assert.equal(calendar.shiftMonth("2026-01-31", 1), "2026-02-28");
  assert.equal(calendar.shiftMonth("2024-01-31", 1), "2024-02-29");
  assert.equal(calendar.shiftMonth("2024-02-29", 12), "2025-02-28");
  assert.equal(calendar.shiftMonth("2026-03-31", -1), "2026-02-28");
  assert.equal(calendar.shiftMonth("2026-05-31", -1), "2026-04-30");

  // Year boundaries
  assert.equal(calendar.shiftMonth("2026-01-15", -1), "2025-12-15");
  assert.equal(calendar.shiftMonth("2025-12-15", 1), "2026-01-15");
  assert.equal(calendar.addDays("2025-12-31", 1), "2026-01-01");
  assert.equal(calendar.addDays("2026-01-01", -1), "2025-12-31");

  // Monday-first week boundaries
  assert.equal(calendar.mondayOf("2026-10-12"), "2026-10-12"); // Monday
  assert.equal(calendar.mondayOf("2026-10-14"), "2026-10-12"); // Wednesday
  assert.equal(calendar.mondayOf("2026-10-18"), "2026-10-12"); // Sunday -> same week Monday

  // Validation rejects invalid calendar dates
  assert.equal(calendar.parseDateKey("2026-02-30"), null);
  assert.ok(calendar.parseDateKey("2024-02-29"));
});

test("monthGridRange produces Monday-first 4, 5, or 6 week grids", () => {
  // Feb 2021 starts Mon Feb 1 and ends Sun Feb 28 -> exact 4 weeks
  const feb2021 = calendar.monthGridRange("2021-02-10");
  assert.equal(feb2021.weeks, 4);
  assert.equal(feb2021.days.length, 28);
  assert.equal(feb2021.days[0], "2021-02-01");
  assert.equal(feb2021.days[27], "2021-02-28");

  // Oct 2026 -> 5 weeks (Sep 28 .. Nov 1)
  const oct2026 = calendar.monthGridRange("2026-10-14");
  assert.equal(oct2026.weeks, 5);
  assert.equal(oct2026.days.length, 35);
  assert.equal(oct2026.days[0], "2026-09-28");
  assert.equal(oct2026.days[34], "2026-11-01");

  // Aug 2026 starts Sat Aug 1 and ends Mon Aug 31 -> 6 weeks
  const aug2026 = calendar.monthGridRange("2026-08-15");
  assert.equal(aug2026.weeks, 6);
  assert.equal(aug2026.days.length, 42);
  assert.equal(aug2026.days[0], "2026-07-27");
});

test("layoutConcurrentEvents splits overlapping intervals and keeps adjacent intervals (end === nextStart) separate", () => {
  const adjacentOnly = [
    { id: "a", time: "09:00", endTime: "10:00" },
    { id: "b", time: "10:00", endTime: "11:00" },
  ];
  const adjacentLayout = calendar.layoutConcurrentEvents(adjacentOnly);
  assert.equal(adjacentLayout.length, 2);
  assert.equal(adjacentLayout[0].columns, 1);
  assert.equal(adjacentLayout[0].column, 0);
  assert.equal(adjacentLayout[0].widthPct, 100);
  assert.equal(adjacentLayout[1].columns, 1);
  assert.equal(adjacentLayout[1].column, 0);
  assert.equal(adjacentLayout[1].widthPct, 100);

  // Overlapping group where C starts exactly when B ends and reuses B's lane
  const mixed = [
    { id: "a", time: "09:00", endTime: "11:00" },
    { id: "b", time: "09:00", endTime: "10:00" },
    { id: "c", time: "10:00", endTime: "11:00" },
    { id: "d", time: "11:00", endTime: "12:00" },
  ];
  const layout = calendar.layoutConcurrentEvents(mixed);
  const byId = Object.fromEntries(layout.map((x) => [x.id, x]));
  assert.equal(byId.a.columns, 2);
  assert.equal(byId.b.columns, 2);
  assert.equal(byId.c.columns, 2);
  assert.notEqual(byId.a.column, byId.b.column);
  assert.equal(byId.c.column, byId.b.column); // C reuses B's freed lane
  assert.equal(byId.a.widthPct, 50);
  // D starts at 11:00 === groupEnd -> flushed into its own full-width group
  assert.equal(byId.d.columns, 1);
  assert.equal(byId.d.widthPct, 100);
});

test("weekAxisStartHour defaults to 7am and expands earlier when early events exist", () => {
  assert.equal(calendar.weekAxisStartHour([{ time: "08:30" }, { time: "16:00" }]), 7);
  assert.equal(calendar.weekAxisStartHour([{ time: "05:30" }, { time: "09:00" }]), 5);
  assert.equal(calendar.weekAxisStartHour([{ time: "" }]), 7);
});

test("role-based filtering and timetable isolation exclude raw timetable rows from default parent view", () => {
  const sources = {
    events: [
      { id: "ev_family", title: "Family dinner", date: "2026-10-14", time: "18:30", kidId: null, category: "social", notes: "" },
      { id: "ev_leo", title: "Swimming", date: "2026-10-14", time: "16:00", kidId: "kid-leo", category: "sports", notes: "" },
      { id: "ev_mia", title: "Piano", date: "2026-10-14", time: "16:00", kidId: "kid-mia", category: "arts", notes: "" },
      { id: "tt_notes", title: "Math 7B", date: "2026-10-14", time: "08:30", kidId: "kid-leo", category: "school", notes: "Timetable" },
      { id: "tt_src", title: "Science", date: "2026-10-14", time: "09:30", kidId: "kid-mia", category: "school", sourceType: "timetable", notes: "Room 4" },
      { id: "tt_api", title: "History", date: "2026-10-14", time: "10:30", kidId: "kid-leo", category: "school", source: "school", isTimetable: true },
    ],
    homework: [
      { id: "hw_leo", title: "Fractions worksheet", dueDate: "2026-10-14", status: "todo", kidId: "kid-leo" },
      { id: "hw_mia", title: "Essay draft", dueDate: "2026-10-14", status: "todo", kidId: "kid-mia" },
      { id: "hw_done", title: "Finished reading", dueDate: "2026-10-14", status: "done", kidId: "kid-leo" },
    ],
    guesses: [
      { id: "guess_1", title: "Robotics?", date: "2026-10-14", time: "15:00", kidId: "kid-leo" },
    ],
  };

  // 1. Default parent view: NO timetable entries, keeps family + both kids + open homework + guesses
  const parentDefault = calendar.filterCalendarItems(sources, {
    dateKey: "2026-10-14",
    isKid: false,
    personId: null,
    showDue: true,
    timetableOnly: false,
  });
  assert.deepEqual(parentDefault.events.map((e) => e.id), ["guess_1", "ev_mia", "ev_leo", "ev_family"]);
  assert.deepEqual(parentDefault.homework.map((h) => h.id), ["hw_mia", "hw_leo"]);

  // 2. Parent filtered to Leo: keeps family-wide events + Leo's events/homework, excludes Mia & timetable
  const parentLeo = calendar.filterCalendarItems(sources, {
    dateKey: "2026-10-14",
    isKid: false,
    personId: "kid-leo",
    showDue: true,
    timetableOnly: false,
  });
  assert.deepEqual(parentLeo.events.map((e) => e.id), ["guess_1", "ev_leo", "ev_family"]);
  assert.deepEqual(parentLeo.homework.map((h) => h.id), ["hw_leo"]);

  // 3. Parent Timetable mode: ONLY timetable entries, zero homework, zero ordinary events
  const parentTimetable = calendar.filterCalendarItems(sources, {
    dateKey: "2026-10-14",
    isKid: false,
    personId: null,
    showDue: true,
    timetableOnly: true,
  });
  assert.deepEqual(parentTimetable.events.map((e) => e.id), ["tt_notes", "tt_src", "tt_api"]);
  assert.deepEqual(parentTimetable.homework, []);

  // 4. Kid session (Leo): ONLY family-wide + Leo's own, NO Mia, NO guesses, NO timetable in normal mode
  const kidDefault = calendar.filterCalendarItems(sources, {
    dateKey: "2026-10-14",
    isKid: true,
    sessionKidId: "kid-leo",
    personId: "kid-mia", // ignored for kid sessions
    showDue: true,
    timetableOnly: false,
  });
  assert.deepEqual(kidDefault.events.map((e) => e.id), ["ev_leo", "ev_family"]);
  assert.deepEqual(kidDefault.homework.map((h) => h.id), ["hw_leo"]);

  // 5. Kid Timetable mode: ONLY Leo's timetable entries, never Mia's
  const kidTimetable = calendar.filterCalendarItems(sources, {
    dateKey: "2026-10-14",
    isKid: true,
    sessionKidId: "kid-leo",
    showDue: true,
    timetableOnly: true,
  });
  assert.deepEqual(kidTimetable.events.map((e) => e.id), ["tt_notes", "tt_api"]);
  assert.deepEqual(kidTimetable.homework, []);
});

test("CSS and JS preserve design tokens, dark mode, reduced motion, 44px targets, and explicit transitions", () => {
  assert.match(cssSource, /html\.dark,\s*\.dark\s*\{/);
  assert.match(cssSource, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(cssSource, /min-height:\s*44px/);
  assert.doesNotMatch(cssSource, /transition:\s*all\b/);
  assert.match(cssSource, /tabular-nums/);
  assert.match(jsSource, /openDay:\s*openDay/);
  assert.match(jsSource, /openTimetable:\s*openTimetable/);
  assert.match(jsSource, /openEvent:\s*openEvent/);
  assert.match(jsSource, /openCreateFromChat:\s*openCreateFromChat/);
  assert.match(jsSource, /getState:\s*getState/);
});

test("FamCalendar renders Month, Day, and Timetable views cleanly via public API", () => {
  const vm = require("node:vm");
  function makeEl(id) {
    return {
      id,
      className: "",
      innerHTML: "",
      children: [],
      dataset: {},
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        contains(c) { return this._set.has(c); },
      },
      appendChild(child) {
        this.children.push(child);
        if (child.id) elements[child.id] = child;
        return child;
      },
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
  }
  const elements = {
    "tab-calendar": makeEl("tab-calendar"),
  };
  const body = makeEl("body");
  const sandbox = {
    window: {
      matchMedia: () => ({ matches: false }),
      dispatchEvent: () => {},
      __sdTestEvents: [
        { id: "ev_1", title: "Swimming", date: "2026-10-14", time: "16:00", endTime: "17:00", location: "Pool", kidId: "kid-1", category: "sports", canEdit: true },
        { id: "ev_2", title: "Dentist", date: "2026-10-14", time: "10:00", endTime: "11:00", kidId: null, category: "other", canEdit: true },
        { id: "ev_3", title: "Soccer pickup", date: "2026-10-14", time: "18:00", endTime: "19:00", kidId: "kid-1", category: "sports", canEdit: true },
        { id: "ev_tt", title: "Math 7B", date: "2026-10-14", time: "08:30", endTime: "09:20", kidId: "kid-1", category: "school", notes: "Timetable" },
      ],
      homeworkItems: [
        { id: "hw_1", title: "Fractions worksheet", subject: "Maths", dueDate: "2026-10-14", status: "todo", kidId: "kid-1", source: "school-api" },
      ],
      currentFamily: {
        id: "fam-1",
        parentIds: ["p-1"],
        parents: [{ id: "p-1", name: "Kate" }],
        kids: [{ id: "kid-1", name: "Leo", color: "#369dd5" }],
      },
      sessionUser: { id: "p-1", role: "parent", name: "Kate" },
    },
    document: {
      readyState: "complete",
      activeElement: null,
      body,
      getElementById: (id) => elements[id] || null,
      createElement: () => makeEl(""),
      addEventListener() {},
    },
    CustomEvent: function (name, init) { return { type: name, detail: init && init.detail }; },
    MutationObserver: undefined,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(jsSource, sandbox);

  const api = sandbox.window.FamCalendar;
  assert.ok(api, "window.FamCalendar must be exposed");

  // Open Day view on 2026-10-14
  api.openDay("2026-10-14");
  const rootHtml = elements["sd-calendar-root"].innerHTML;
  assert.equal(api.getState().mode, "day");
  assert.equal(api.getState().selectedDate, "2026-10-14");
  assert.match(rootHtml, /Swimming/);
  assert.match(rootHtml, /Pool/);
  assert.equal((rootHtml.match(/I'll pick up/g) || []).length, 1);
  assert.match(rootHtml, /Homework deadlines/);
  assert.match(rootHtml, /Fractions worksheet/);
  assert.match(rootHtml, /Schedule study time/);
  assert.doesNotMatch(rootHtml, /Math 7B/); // timetable hidden in normal Day view

  // Open Detail Modal for Swimming
  assert.equal(api.openEvent("ev_1"), true);
  const modalHtml = elements["sd-cal-modal-host"].innerHTML;
  assert.match(modalHtml, /Swimming/);
  assert.match(modalHtml, /Pool/);
  assert.match(modalHtml, /Share in family chat/);
  assert.match(modalHtml, /Edit event/);
  assert.match(modalHtml, /Delete event/);

  // Open Create from Chat
  api.openCreateFromChat({
    title: "Pack swim bag",
    date: "2026-10-15",
    time: "15:30",
    kidId: "kid-1",
    location: "Sports Hall",
    sourceMessageId: "m_abc",
    notes: "From chat",
  });
  const formHtml = elements["sd-cal-modal-host"].innerHTML;
  assert.match(formHtml, /Add event/);
  assert.match(formHtml, /Pack swim bag/);
  assert.match(formHtml, /Sports Hall/);
  assert.match(formHtml, /2026-10-15/);

  // Open Timetable mode -> read-only, shows Math 7B, hides Add event
  api.openTimetable("kid-1");
  assert.equal(api.getState().timetableOnly, true);
  assert.equal(api.getState().mode, "week");
  const ttHtml = elements["sd-calendar-root"].innerHTML;
  assert.match(ttHtml, /Math 7B/);
  assert.doesNotMatch(ttHtml, /Swimming/);
  assert.doesNotMatch(ttHtml, /Fractions worksheet/);
  assert.doesNotMatch(ttHtml, /data-cal-action="newEvent"/);
  assert.doesNotMatch(ttHtml, /data-cal-slot-date/);
});
