"use strict";
/**
 * Family calendar events (manually-added appointments). Stored SERVER-SIDE and
 * scoped per family, so they sync across web + iOS + every family member —
 * unlike the original web localStorage events which never left one device.
 * School-feed events (lib/school-feeds) stay separate and read-only.
 */
const crypto = require("crypto");
const db = require("./db");
const family = require("./family");

const CATEGORIES = new Set(["school", "sports", "arts", "social", "other"]);
const REPEATS = new Set(["none", "daily", "weekly", "biweekly", "monthly"]);
const STEP_DAYS = { daily: 1, weekly: 7, biweekly: 14 };
const SOURCE_TYPE_RE = /^[a-z][a-z0-9_-]{0,31}$/;
const SOURCE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;

// Mirrors lib/school-feeds.js WINDOW_PAST_MS/WINDOW_FUTURE_MS so the default
// "no from/to given" window matches the school-feed sync horizon.
const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_PAST_MS = 14 * DAY_MS;
const WINDOW_FUTURE_MS = 92 * DAY_MS;

// Hard ceiling on generated occurrences per series per listEvents call. The
// window cap already bounds this in practice (a few hundred occurrences at
// most); this only guards a degenerate daily series with a start date years
// in the past and no repeatUntil.
// ponytail: fixed cap, not configurable — raise if a real use case needs it.
const MAX_OCCURRENCES = 1000;

function root() {
  const r = db.load();
  if (!r.familyEvents) r.familyEvents = {};
  return r;
}
function famList(familyId) {
  const r = root();
  if (!r.familyEvents[familyId]) r.familyEvents[familyId] = [];
  return r.familyEvents[familyId];
}
function eid() { return "ev_" + crypto.randomBytes(9).toString("hex"); }
function cleanDate(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) ? String(d) : null; }
function cleanTime(t) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(t || ""));
  if (!m) return "";
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h >= 0 && h <= 23 && min >= 0 && min <= 59 ? `${m[1]}:${m[2]}` : "";
}
function cleanRepeat(r) { return REPEATS.has(r) ? r : "none"; }
function cleanLocation(location) {
  if (location === undefined || location === null) return null;
  const s = String(location).trim().slice(0, 120);
  return s || null;
}
function cleanDriverMemberId(fam, driverMemberId) {
  if (driverMemberId === undefined || driverMemberId === null || driverMemberId === "") {
    return { driverMemberId: null };
  }
  const id = String(driverMemberId).trim();
  if (!fam || !fam.parentIds || !fam.parentIds.includes(id)) {
    return { error: "Driver must be an adult family member." };
  }
  return { driverMemberId: id };
}
function resolveDriverName(driverMemberId) {
  if (!driverMemberId) return null;
  try {
    const store = require("./store");
    const u = store.getUser(driverMemberId);
    if (!u) return null;
    const fullName = (u.data && u.data.profile && u.data.profile.name) || u.email || "Parent";
    return fullName.trim().split(/\s+/)[0] || fullName;
  } catch (_) {
    return null;
  }
}
function cleanSource(sourceType, sourceId) {
  const hasType = sourceType !== undefined && sourceType !== null;
  const hasId = sourceId !== undefined && sourceId !== null;
  if (!hasType && !hasId) return { sourceType: null, sourceId: null };
  if (!hasType || !hasId) return { error: "Source type and source id must be provided together." };

  const type = String(sourceType).trim();
  const id = String(sourceId).trim();
  if (!SOURCE_TYPE_RE.test(type)) return { error: "Invalid event source type." };
  if (!SOURCE_ID_RE.test(id)) return { error: "Invalid event source id." };
  return { sourceType: type, sourceId: id };
}

function parseYMD(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function formatYMD(dt) { return dt.toISOString().slice(0, 10); }

function addEvent(familyId, { title, date, time, endTime, notes, location, category, kidId, endDate, repeat, repeatUntil, createdBy, sourceType, sourceId, driverMemberId } = {}) {
  const fam = family.getFamily(familyId);
  if (!fam) return { error: "Family not found." };
  const cleanDriver = cleanDriverMemberId(fam, driverMemberId);
  if (cleanDriver.error) return cleanDriver;
  const source = cleanSource(sourceType, sourceId);
  if (source.error) return source;
  if (source.sourceType && source.sourceId) {
    const existing = getBySource(familyId, source.sourceType, source.sourceId);
    if (existing) return { event: existing, existing: true };
  }
  const t = String(title || "").trim().slice(0, 200);
  if (!t) return { error: "Give the event a title." };
  const d = cleanDate(date);
  if (!d) return { error: "Pick a valid date." };
  const ed = cleanDate(endDate);
  if (ed && ed < d) return { error: "End date can't be before the start date." };
  const event = {
    id: eid(),
    familyId,
    title: t,
    date: d,
    endDate: ed && ed !== d ? ed : null,
    time: cleanTime(time),
    endTime: cleanTime(endTime),
    notes: String(notes || "").trim().slice(0, 1000),
    location: cleanLocation(location),
    category: CATEGORIES.has(category) ? category : "other",
    kidId: kidId && fam.kids.some((k) => k.id === kidId) ? kidId : null,
    driverMemberId: cleanDriver.driverMemberId,
    repeat: cleanRepeat(repeat),
    repeatUntil: cleanDate(repeatUntil),
    source: "manual",
    createdBy: createdBy || null,
    createdAt: new Date().toISOString(),
  };
  if (source.sourceType && source.sourceId) {
    event.sourceType = source.sourceType;
    event.sourceId = source.sourceId;
  }
  famList(familyId).push(event);
  db.persist();
  return { event, existing: false };
}

// A requester may manage (edit/delete) an event when they're a parent (parents
// manage the whole family) or when they created it themselves (including a
// kid managing their own event). Legacy events with no createdBy fall through
// to parent-only, since we can't safely attribute them to any one kid.
function canManage(event, { userId, isParent } = {}) {
  if (isParent) return true;
  return !!(event && event.createdBy && event.createdBy === userId);
}

function updateEvent(familyId, id, patch = {}) {
  const fam = family.getFamily(familyId);
  if (!fam) return { error: "Family not found." };
  const list = famList(familyId);
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return { error: "Event not found." };
  const event = list[i];

  const next = Object.assign({}, event);

  if (patch.title !== undefined) {
    const t = String(patch.title || "").trim().slice(0, 200);
    if (!t) return { error: "Give the event a title." };
    next.title = t;
  }
  if (patch.date !== undefined) {
    const d = cleanDate(patch.date);
    if (!d) return { error: "Pick a valid date." };
    next.date = d;
  }
  if (patch.endDate !== undefined) {
    const ed = cleanDate(patch.endDate);
    next.endDate = ed && ed !== next.date ? ed : null;
  }
  if (next.endDate && next.endDate < next.date) {
    return { error: "End date can't be before the start date." };
  }
  if (patch.time !== undefined) next.time = cleanTime(patch.time);
  if (patch.endTime !== undefined) next.endTime = cleanTime(patch.endTime);
  if (patch.notes !== undefined) next.notes = String(patch.notes || "").trim().slice(0, 1000);
  if (patch.location !== undefined) next.location = cleanLocation(patch.location);
  if (patch.category !== undefined) next.category = CATEGORIES.has(patch.category) ? patch.category : "other";
  if (patch.kidId !== undefined) {
    next.kidId = patch.kidId && fam.kids.some((k) => k.id === patch.kidId) ? patch.kidId : null;
  }
  if (patch.driverMemberId !== undefined) {
    const cleanDriver = cleanDriverMemberId(fam, patch.driverMemberId);
    if (cleanDriver.error) return cleanDriver;
    next.driverMemberId = cleanDriver.driverMemberId;
  }
  if (patch.repeat !== undefined) next.repeat = cleanRepeat(patch.repeat);
  if (patch.repeatUntil !== undefined) next.repeatUntil = cleanDate(patch.repeatUntil);

  // Immutable fields (createdBy/id/familyId/source) are never touched above.
  list[i] = next;
  db.persist();
  return { event: next };
}

function claimPickup(familyId, id, userId) {
  const fam = family.getFamily(familyId);
  if (!fam) return { error: "Family not found.", status: 404 };
  const list = famList(familyId);
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return { error: "Event not found.", status: 404 };
  const ev = list[i];
  if (!fam.parentIds || !fam.parentIds.includes(userId)) {
    return { error: "Driver must be an adult family member.", status: 403 };
  }
  if (ev.driverMemberId === userId) {
    return { event: ev, changed: false };
  }
  if (ev.driverMemberId && ev.driverMemberId !== userId) {
    return { conflict: true, error: "Pickup already claimed.", event: ev, status: 409 };
  }
  const next = Object.assign({}, ev, { driverMemberId: userId });
  list[i] = next;
  db.persist();
  return { event: next, changed: true };
}

function releasePickup(familyId, id, userId) {
  const fam = family.getFamily(familyId);
  if (!fam) return { error: "Family not found.", status: 404 };
  const list = famList(familyId);
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return { error: "Event not found.", status: 404 };
  const ev = list[i];
  if (!fam.parentIds || !fam.parentIds.includes(userId)) {
    return { error: "Driver must be an adult family member.", status: 403 };
  }
  if (ev.driverMemberId !== userId) {
    return {
      conflict: true,
      error: ev.driverMemberId ? "Pickup claimed by another parent." : "Pickup is not claimed.",
      event: ev,
      status: 409,
    };
  }
  const next = Object.assign({}, ev, { driverMemberId: null });
  list[i] = next;
  db.persist();
  return { event: next, changed: true };
}

// ponytail: per-occurrence edits/exceptions are out of scope — deleting a
// recurring event removes the whole series. Upgrade path if a single
// occurrence ever needs to move/cancel independently: an `exdates: []`
// array on the event (skip those dates when expanding) plus per-date
// overrides, rather than materializing every occurrence as its own record.
function occurrenceIntersects(startYMD, endYMD, from, to) {
  return startYMD <= to && endYMD >= from;
}

function makeOccurrence(event, dateObj, endDeltaMs) {
  const date = formatYMD(dateObj);
  const endDate = event.endDate ? formatYMD(new Date(dateObj.getTime() + endDeltaMs)) : null;
  return Object.assign({}, event, {
    date,
    endDate,
    occurrenceDate: date,
    seriesId: event.id,
    recurring: true,
  });
}

function expandRecurring(event, from, to) {
  const start = parseYMD(event.date);
  const endDeltaMs = event.endDate ? parseYMD(event.endDate).getTime() - start.getTime() : 0;
  const cutoff = event.repeatUntil && event.repeatUntil < to ? event.repeatUntil : to;
  const out = [];

  if (event.repeat === "monthly") {
    const day = start.getUTCDate();
    let year = start.getUTCFullYear();
    let month = start.getUTCMonth();
    for (let i = 0; i < MAX_OCCURRENCES; i++) {
      const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      if (day <= daysInMonth) {
        const occStart = new Date(Date.UTC(year, month, day));
        const occStartYMD = formatYMD(occStart);
        if (occStartYMD > cutoff) break;
        const occEndYMD = event.endDate ? formatYMD(new Date(occStart.getTime() + endDeltaMs)) : occStartYMD;
        if (occurrenceIntersects(occStartYMD, occEndYMD, from, to)) out.push(makeOccurrence(event, occStart, endDeltaMs));
      }
      month += 1;
      if (month > 11) { month = 0; year += 1; }
    }
    return out;
  }

  const step = STEP_DAYS[event.repeat];
  let cur = start;
  for (let i = 0; i < MAX_OCCURRENCES; i++) {
    const occStartYMD = formatYMD(cur);
    if (occStartYMD > cutoff) break;
    const occEndYMD = event.endDate ? formatYMD(new Date(cur.getTime() + endDeltaMs)) : occStartYMD;
    if (occurrenceIntersects(occStartYMD, occEndYMD, from, to)) out.push(makeOccurrence(event, cur, endDeltaMs));
    cur = new Date(cur.getTime() + step * DAY_MS);
  }
  return out;
}

function listEvents(familyId, { from, to } = {}) {
  let f = cleanDate(from);
  let t = cleanDate(to);
  if (!f || !t) {
    const now = Date.now();
    f = formatYMD(new Date(now - WINDOW_PAST_MS));
    t = formatYMD(new Date(now + WINDOW_FUTURE_MS));
  }
  const out = [];
  for (const e of famList(familyId)) {
    if (e.repeat && e.repeat !== "none") {
      out.push(...expandRecurring(e, f, t));
    } else if (occurrenceIntersects(e.date, e.endDate || e.date, f, t)) {
      out.push(e);
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

function getById(familyId, id) {
  return famList(familyId).find((e) => e.id === id) || null;
}

function getBySource(familyId, sourceType, sourceId) {
  return famList(familyId).find((e) => e.sourceType === sourceType && e.sourceId === sourceId) || null;
}

function removeEvent(familyId, id) {
  const list = famList(familyId);
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return { error: "Event not found." };
  list.splice(i, 1);
  db.persist();
  return { ok: true };
}

function legacyExtensionImportKind(event, kidId) {
  if (!event || event.kidId !== kidId) return null;
  if (event.sourceType === "eca") return "activities";
  if (event.sourceType) return null;
  if (event.source === "timetable-import") return "timetable";
  if (event.category !== "school") return null;

  const notes = String(event.notes || "");
  if (notes === "Timetable") return "timetable";
  if (notes === "Signed up activity") return "activities";
  if (!notes.startsWith("Import warning — needs review:")) return null;
  if (notes.includes("Raw values — day:") && notes.includes("; period:")) return "timetable";
  if (notes.includes("; clubId:") || notes.includes("; timeslot:")) return "activities";
  if (event.title === "Imported timetable item — needs review") return "timetable";
  if (event.title === "Imported activity — needs review") return "activities";
  return null;
}

function removeLegacyExtensionSchoolEvents(familyId, kidId) {
  const list = famList(familyId);
  const removed = { timetable: 0, activities: 0, removedIds: [] };
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const kind = legacyExtensionImportKind(list[index], kidId);
    if (!kind) continue;
    removed[kind] += 1;
    removed.removedIds.push(list[index].id);
    list.splice(index, 1);
  }
  if (removed.removedIds.length) db.persist();
  return removed;
}

module.exports = {
  addEvent,
  listEvents,
  getById,
  getBySource,
  removeEvent,
  removeLegacyExtensionSchoolEvents,
  updateEvent,
  claimPickup,
  releasePickup,
  canManage,
  CATEGORIES,
  cleanLocation,
  cleanDriverMemberId,
  resolveDriverName,
};
