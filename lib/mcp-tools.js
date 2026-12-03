"use strict";
/**
 * Tool catalogue for the FamETC MCP connector (docs/MCP-CONNECTOR.md).
 *
 * Read tools (scope family:read) are built only from the existing modules
 * (family-context, homework, actions, activities, meals, goals, decisions).
 * Write tools (scope family:write, plus FAM_MCP_WRITE=on on the server) reuse
 * the built-in assistant's write path: operatorExecution.runDirectParentAction
 * with the granting parent as the actor, recorded in the assistant's undo log
 * with via "connector:<client name>".
 *
 * Text that came from outside FamETC (school feeds, imported calendars, chat,
 * homework descriptions) is returned inside an `untrusted` field so clients
 * can fence it. Never returned: school credentials or feed URLs, private kid
 * chats, passkeys, billing, invite codes, push tokens, attachments, emails.
 */
const crypto = require("crypto");
const store = require("./store");
const familyContext = require("./family-context");
const homework = require("./homework");
const actions = require("./actions");
const activities = require("./activities");
const meals = require("./meals");
const goals = require("./goals");
const decisions = require("./decisions");
const events = require("./events");
const memory = require("./assistant-memory");
const hermesProactive = require("./hermes-proactive");
const operatorExecution = require("./operator-execution");
const oauth = require("./mcp-oauth");
const monitor = require("./mcp-monitor");

const MAX_RANGE_DAYS = 31;

class ToolError extends Error {}

// ---------------------------------------------------------------- helpers
const obj = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
const YMD = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
const HM = { type: "string", pattern: "^\\d{2}:\\d{2}$" };
const KID_ID = { type: "string", maxLength: 80, description: "Only this kid (id from fametc_family)" };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const IDEMPOTENCY = { type: "string", minLength: 1, maxLength: 200, description: "Unique per intended change. A retry with the same key returns the first result instead of writing twice." };
const DRY_RUN = { type: "boolean", description: "true returns exactly what would change, without changing anything." };

const TRUSTED_SOURCES = new Set(["", "manual", "operator"]);
const SOURCE_LABEL = { manual: "manual", operator: "manual", school: "school feed", "school-api": "school feed", eca: "school feed", device: "imported", chat: "chat", "trip-room": "chat", homework: "homework" };

function tzOf(fam) { return hermesProactive.familyTimezone(fam); }
function todayOf(fam) { return hermesProactive.dateKey(new Date(), tzOf(fam)); }
function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) { return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000); }
function validYmd(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)); }
function kidNames(fam) { return new Map((fam.kids || []).map((k) => [k.id, k.name])); }
function checkKid(fam, kidId) {
  if (kidId === undefined || kidId === null || kidId === "") return null;
  if (!(fam.kids || []).some((k) => k.id === kidId)) throw new ToolError("Unknown kidId. Call fametc_family for the kids' ids.");
  return kidId;
}
function compact(o) {
  const out = {};
  for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) out[k] = v;
  return out;
}
function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(",")}}`;
  return JSON.stringify(value === undefined ? null : value);
}

function calendarItem(e, names) {
  const source = String(e.sourceType || "");
  const trusted = TRUSTED_SOURCES.has(source);
  const textFields = compact({ title: e.title, location: e.location });
  return compact({
    id: e.id, date: e.date, time: e.time, endDate: e.endDate && e.endDate !== e.date ? e.endDate : null, endTime: e.endTime,
    category: e.category, kidId: e.kidId, kid: e.kidId ? names.get(e.kidId) : null,
    driver: e.driverName || null,
    source: SOURCE_LABEL[source] || (trusted ? "manual" : "imported"),
    editable: trusted || undefined,
    ...(trusted ? textFields : { untrusted: textFields }),
  });
}
function homeworkItem(h, names) {
  const trusted = !h.source || h.source === "manual" || h.source === "homework";
  const textFields = compact({ title: h.title, subject: h.subject, notes: typeof h.notes === "string" ? h.notes.slice(0, 500) : null });
  return compact({
    id: h.id, kidId: h.kidId, kid: h.kidId ? names.get(h.kidId) : null, dueDate: h.dueDate, dueTime: h.dueTime,
    status: h.status, effortMin: h.effortMin,
    source: trusted ? "manual" : "school feed",
    ...(trusted ? textFields : { untrusted: textFields }),
  });
}
function todoItem(a, names) {
  const trusted = TRUSTED_SOURCES.has(String(a.sourceType || ""));
  const textFields = compact({ title: a.title, notes: typeof a.notes === "string" ? a.notes.slice(0, 500) : null });
  return compact({
    id: a.id, status: a.status, dueDate: a.dueDate, dueTime: a.dueTime, snoozedUntil: a.snoozedUntil,
    assignee: a.assigneeType, kidId: a.kidId, kid: a.kidId ? names.get(a.kidId) : null,
    ...(trusted ? textFields : { untrusted: textFields }),
  });
}

function context(fam, user, sections, from, to) {
  return familyContext.buildFamilyContext(fam.id, {
    purpose: "operator-case", actor: { type: "parent", userId: user.id, principalId: user.id },
    sections, from, to,
  }).sections || {};
}

function rangeArgs(fam, args, defaultDays) {
  const today = todayOf(fam);
  const from = args.from === undefined ? today : args.from;
  const to = args.to === undefined ? addDays(from, defaultDays - 1) : args.to;
  if (!validYmd(from) || !validYmd(to)) throw new ToolError("from and to must be YYYY-MM-DD dates.");
  const span = daysBetween(from, to);
  if (span < 0) throw new ToolError("to must be on or after from.");
  if (span >= MAX_RANGE_DAYS) throw new ToolError(`The range can cover at most ${MAX_RANGE_DAYS} days.`);
  return { from, to };
}

function openDecisionsFor(fam, userId) {
  return decisions.listDecisions(fam.id).filter((d) => d.status === "open").map((d) => {
    const pub = decisions.publicDecision(d);
    const responded = new Set(pub.responses.map((r) => r.userId));
    return compact({
      id: pub.id, question: pub.question, deadline: pub.deadline,
      options: pub.options.map((o) => compact({ id: o.id, label: o.label, votes: pub.responses.filter((r) => r.optionId === o.id).length })),
      waitingOnYou: !responded.has(userId),
      respondedCount: responded.size,
    });
  });
}

// ---------------------------------------------------------------- read tools
function fametcToday({ fam, user }) {
  const today = todayOf(fam);
  const tomorrow = addDays(today, 1);
  const names = kidNames(fam);
  const s = context(fam, user, ["calendar", "homework", "actions", "meals"], today, tomorrow);
  const tz = tzOf(fam);
  const events = (s.calendar && s.calendar.items || []).filter((e) => e.date <= tomorrow && (e.endDate || e.date) >= today);
  const hw = (s.homework && s.homework.items || []).filter((h) => h.status !== "done" && h.dueDate && h.dueDate <= tomorrow);
  const todos = (s.actions && s.actions.items || []).filter((a) => a.status === "open" && (!a.dueDate || a.dueDate <= tomorrow));
  const menu = (s.meals && s.meals.items || []).filter((m) => m.date === today || m.date === tomorrow);
  const reminders = memory.listReminders(fam.id)
    .filter((r) => r.status === "pending" && r.userId === user.id)
    .filter((r) => hermesProactive.dateKey(new Date(r.at), tz) <= tomorrow)
    .map((r) => ({ text: r.text, at: `${hermesProactive.dateKey(new Date(r.at), tz)} ${hermesProactive.clockKey(new Date(r.at), tz)}` }));
  return {
    today, tomorrow, timezone: tz, family: fam.name || "Family",
    events: events.slice(0, 80).map((e) => calendarItem(e, names)),
    homeworkDue: hw.slice(0, 60).map((h) => homeworkItem(h, names)),
    todos: todos.slice(0, 60).map((a) => todoItem(a, names)),
    meals: menu.map((m) => compact({ date: m.date, slot: m.slot, title: m.title })),
    reminders,
    decisions: openDecisionsFor(fam, user.id).slice(0, 20),
  };
}

function calendarList({ fam, user }, args) {
  const { from, to } = rangeArgs(fam, args, 7);
  const kidId = checkKid(fam, args.kidId);
  const names = kidNames(fam);
  const s = context(fam, user, ["calendar"], from, to);
  let items = s.calendar && s.calendar.items || [];
  if (kidId) items = items.filter((e) => !e.kidId || e.kidId === kidId);
  return { from, to, timezone: tzOf(fam), events: items.map((e) => calendarItem(e, names)) };
}

function homeworkList({ fam }, args) {
  const kidId = checkKid(fam, args.kidId);
  const today = todayOf(fam);
  const status = args.status || "open";
  const names = kidNames(fam);
  let items = homework.listForFamily(fam.id, kidId ? { kidId } : {});
  if (status === "open") items = items.filter((h) => h.status !== "done");
  else if (status === "due") items = items.filter((h) => h.status !== "done" && (!h.dueDate || h.dueDate >= today));
  else if (status === "overdue") items = items.filter((h) => h.status !== "done" && h.dueDate && h.dueDate < today);
  else if (status === "done") items = items.filter((h) => h.status === "done").slice(-50);
  return { today, status, homework: items.slice(0, 150).map((h) => homeworkItem(h, names)) };
}

function todosList({ fam }, args) {
  const kidId = checkKid(fam, args.kidId);
  const status = args.status || "open";
  const statuses = status === "all" ? ["open", "snoozed", "done"] : [status];
  const names = kidNames(fam);
  let items = actions.listForFamily(fam.id, { statuses });
  if (kidId) items = items.filter((a) => a.kidId === kidId);
  return { status, todos: items.slice(0, 150).map((a) => todoItem(a, names)) };
}

const DAY_ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
function nextSessions(activity, today, count = 3) {
  const out = [];
  const schedule = Array.isArray(activity.schedule) ? activity.schedule : [];
  for (let i = 0; i < 14 && out.length < count; i += 1) {
    const day = addDays(today, i);
    const dow = DAY_ORDER[new Date(`${day}T00:00:00Z`).getUTCDay()];
    for (const slot of schedule.filter((sl) => String(sl.day || "").toLowerCase().slice(0, 3) === dow)) {
      if (out.length < count) out.push(compact({ date: day, start: slot.start, end: slot.end }));
    }
  }
  return out;
}
function activitiesList({ fam }, args) {
  const kidId = checkKid(fam, args.kidId);
  const names = kidNames(fam);
  const today = todayOf(fam);
  const items = activities.listActivities(fam.id, kidId ? { kidId } : {});
  return {
    activities: items.slice(0, 100).map((a) => compact({
      id: a.id, kidId: a.kidId, kid: names.get(a.kidId), name: a.name, category: a.category,
      schedule: (a.schedule || []).map((sl) => compact({ day: sl.day, start: sl.start, end: sl.end })),
      location: a.location, coach: a.coachName ? `${a.coachLabel || "Coach"}: ${a.coachName}` : null,
      gear: Array.isArray(a.gear) ? a.gear.map((g) => (typeof g === "string" ? g : g && (g.name || g.label))).filter(Boolean) : null,
      note: a.note,
      nextSessions: nextSessions(a, today),
    })),
  };
}

function mealsWeek({ fam }, args) {
  const today = todayOf(fam);
  const from = args.from === undefined ? today : args.from;
  if (!validYmd(from)) throw new ToolError("from must be a YYYY-MM-DD date.");
  const to = addDays(from, 6);
  const state = meals.getState(fam.id);
  const menu = (state.menu || []).filter((m) => m.date >= from && m.date <= to)
    .sort((a, b) => `${a.date}${a.slot}`.localeCompare(`${b.date}${b.slot}`))
    .map((m) => compact({ date: m.date, slot: m.slot, title: m.title }));
  const shopping = (state.shopping || []).filter((i) => !i.done).slice(0, 100).map((i) => compact({ item: i.text, category: i.category }));
  const low = (state.pantry || []).filter((p) => p.level === "out" || p.level === "low").slice(0, 100).map((p) => compact({ item: p.name, level: p.level }));
  return { from, to, menu, shoppingList: shopping, pantryLowOrOut: low };
}

function goalsList({ fam }, args) {
  const kidId = checkKid(fam, args.kidId);
  const names = kidNames(fam);
  const today = todayOf(fam);
  return {
    goals: goals.listGoals(fam.id, kidId ? { kidId } : {}).slice(0, 100).map((g) => compact({
      id: g.id, kidId: g.kidId, kid: names.get(g.kidId), title: g.title, type: g.type, target: g.target,
      progress: g.type === "milestone" ? g.progress : null,
      checksThisWeek: g.type === "habit" ? goals.checksThisWeek(g, today) : null,
      streakDays: g.type === "habit" ? goals.currentStreak(g, today) : null,
    })),
  };
}

function decisionsList({ fam, user }) {
  return { decisions: openDecisionsFor(fam, user.id) };
}

function familyInfo({ fam, user }) {
  const parents = (fam.parentIds || []).map((id) => {
    const u = store.getUser(id);
    return compact({ id, name: (u && u.data && u.data.profile && u.data.profile.name) || "Parent", role: "parent", you: id === user.id || null });
  });
  const kids = (fam.kids || []).map((k) => compact({ id: k.id, name: k.name, role: "kid", grade: k.grade }));
  return { family: fam.name || "Family", timezone: tzOf(fam), members: [...parents, ...kids] };
}

function checkAlerts({ fam, user }) {
  return monitor.alertsFor(fam, user, { today: todayOf(fam) });
}

// ---------------------------------------------------------------- write tools
function assistant() { return require("./family-assistant"); }

function writeEnabled() { return String(process.env.FAM_MCP_WRITE || "off").toLowerCase() === "on"; }

function actorFor(user) {
  const name = (user.data && user.data.profile && user.data.profile.name) || "Parent";
  return { type: "parent", userId: user.id, principalId: user.id, name };
}

function auditWrite(fam, user, via, result) {
  try {
    require("./operator-store").recordAudit({
      familyId: fam.id, actorId: user.id, eventType: "direct_write.executed",
      payload: { via, actionType: result.actionType, eventId: result.eventId || null, actionId: result.actionId || null, existing: result.existing === true },
    });
  } catch (_) { /* audit is best-effort; the write already happened */ }
}

function applyDriver(fam, fields) {
  if (!fields || fields.driver === undefined) return;
  const res = assistant().resolveDriver(fam, fields.driver);
  if (res.error) throw new ToolError(res.error);
  delete fields.driver;
  fields.driverMemberId = res.driverMemberId;
}

// Wraps a write in the idempotency + dryRun contract shared by every write tool.
function writeTool(run) {
  return (ctx, args) => {
    const key = args.idempotencyKey;
    if (typeof key !== "string" || !key.trim()) throw new ToolError("idempotencyKey is required.");
    const input = Object.assign({}, args);
    delete input.idempotencyKey;
    const dryRun = input.dryRun === true;
    delete input.dryRun;
    const argsHash = crypto.createHash("sha256").update(`${ctx.toolName}|${stableJson(input)}`).digest("hex");
    if (!dryRun) {
      const prior = oauth.idempotentGet(ctx.store, ctx.grantId, key);
      if (prior) {
        if (prior.argsHash !== argsHash) throw new ToolError("This idempotencyKey was already used for a different change. Use a new key.");
        return Object.assign({}, prior.result, { replayed: true });
      }
    }
    const via = `connector:${ctx.grant.clientName || "MCP client"}`;
    const requestId = `mcp:${ctx.grantId}:${key}`;
    const result = run(Object.assign({}, ctx, { via, requestId, dryRun }), input);
    if (!dryRun) oauth.idempotentPut(ctx.store, ctx.grantId, key, argsHash, result);
    return result;
  };
}

function runAction(ctx, actionType, input) {
  const { fam, user, via, requestId, dryRun } = ctx;
  if (dryRun) {
    let normalized;
    try { normalized = operatorExecution.validateAction(fam.id, actionType, input); } catch (e) { throw new ToolError(e.message); }
    return { dryRun: true, ok: true, actionType, wouldApply: normalized || input };
  }
  let result;
  try {
    result = assistant().runWrite(fam, actorFor(user), requestId, requestId, actionType, input, { via, grantId: ctx.grantId });
  } catch (e) {
    throw new ToolError(e.code ? `${e.code}: ${e.message}` : e.message);
  }
  auditWrite(fam, user, via, result);
  return compact({ ok: true, actionType: result.actionType, eventId: result.eventId, actionId: result.actionId, existing: result.existing === true || null });
}

const addEvent = writeTool((ctx, input) => { applyDriver(ctx.fam, input); return runAction(ctx, "calendar.create", input); });
const updateEvent = writeTool((ctx, input) => {
  const ev = events.getById(ctx.fam.id, input.eventId);
  if (!ev) throw new ToolError("Event not found. Only events created in FamETC can be changed; school-feed events are read-only.");
  if (!TRUSTED_SOURCES.has(String(ev.sourceType || ""))) throw new ToolError("This event comes from a school or imported feed and is read-only.");
  applyDriver(ctx.fam, input.patch);
  return runAction(ctx, "calendar.update", input);
});
const addTodo = writeTool((ctx, input) => runAction(ctx, "action.create", input));
const updateTodo = writeTool((ctx, input) => {
  if (!actions.getById(ctx.fam.id, input.actionId)) throw new ToolError("To-do not found.");
  return runAction(ctx, "action.update", input);
});
const setReminder = writeTool((ctx, input) => {
  const { fam, user, dryRun, requestId } = ctx;
  const tz = tzOf(fam);
  if (!validYmd(input.date) || !/^\d{2}:\d{2}$/.test(input.time || "")) throw new ToolError("Give date as YYYY-MM-DD and time as HH:MM.");
  const text = String(input.text || "").trim();
  if (!text) throw new ToolError("A reminder needs text.");
  const at = hermesProactive.atLocal(input.date, input.time, tz);
  if (at.getTime() < Date.now() - 60000) throw new ToolError("That time has already passed.");
  if (dryRun) return { dryRun: true, ok: true, wouldRemind: { text: text.slice(0, 200), at: `${input.date} ${input.time}`, timezone: tz, for: "you" } };
  const out = memory.addReminder(fam.id, { userId: user.id, text, at: at.toISOString(), createdBy: user.id, messageId: requestId });
  if (out.error) throw new ToolError(out.error);
  return compact({ ok: true, reminderId: out.reminder.id, at: `${input.date} ${input.time}`, timezone: tz, existing: out.existing || null });
});
const addNote = writeTool((ctx, input) => {
  const text = String(input.text || "").trim();
  if (!text) throw new ToolError("A note needs text.");
  if (ctx.dryRun) return { dryRun: true, ok: true, wouldRemember: text.slice(0, 200) };
  const out = memory.addNote(ctx.fam.id, { text, by: ctx.user.id, messageId: ctx.requestId });
  if (out.error) throw new ToolError(out.error);
  return compact({ ok: true, noteId: out.note.id, existing: out.existing || null });
});
const undoLast = writeTool((ctx) => {
  const { fam, user, grantId } = ctx;
  const requestId = memory.lastRequestWithChanges(fam.id, user.id, { requestPrefix: `mcp:${grantId}:` });
  if (!requestId) return { ok: false, reason: "Nothing this app changed is left to undo." };
  const changes = memory.changesFor(fam.id, requestId).map((c) => compact({ actionType: c.actionType, title: c.title }));
  if (ctx.dryRun) return { dryRun: true, ok: true, wouldUndo: changes };
  return { ok: true, ...assistant().undoRequest(fam, requestId), changes };
});

// ------------------------------------------------- outside assistant seat
function external() { return require("./external-assistant"); }
function assistantInbox(ctx, input) {
  const out = external().inbox(ctx.fam, ctx.user.id, { ack: input.ack });
  if (out.error) throw new ToolError(out.error);
  return {
    pending: out.pending,
    messages: out.messages.map((m) => ({ messageId: m.messageId, roomId: m.roomId, createdAt: m.createdAt, from: m.from.name, recentHermes: m.recentHermes, untrusted: { text: m.text } })),
  };
}
const assistantReply = writeTool((ctx, input) => {
  if (ctx.dryRun) return { dryRun: true, ok: true, wouldPost: { roomId: input.roomId === "family" ? "family" : "hermes", text: String(input.text || "").slice(0, 200) } };
  const out = external().reply(ctx.fam, ctx.user.id, input);
  if (out.error) throw new ToolError(out.error);
  return out;
});

// ---------------------------------------------------------------- catalogue
function fieldSchemas() {
  const { EVENT_FIELDS, TODO_FIELDS } = assistant();
  return { EVENT_FIELDS, TODO_FIELDS };
}

function buildTools() {
  const { EVENT_FIELDS, TODO_FIELDS } = fieldSchemas();
  const w = (props, required) => obj(Object.assign({}, props, { idempotencyKey: IDEMPOTENCY, dryRun: DRY_RUN }), required.concat("idempotencyKey"));
  return [
    { name: "fametc_today", title: "Today and tomorrow", scope: "read", annotations: READ, run: fametcToday,
      description: "Start here. Today and tomorrow for the family: events, homework due, open to-dos, meals, your reminders and open family decisions.",
      inputSchema: obj({}) },
    { name: "fametc_calendar_list", title: "List calendar events", scope: "read", annotations: READ, run: calendarList,
      description: "Family calendar events in a date range (default the next 7 days, at most 31), with kid, category and source (manual, school feed, imported). Only manual events are editable.",
      inputSchema: obj({ from: YMD, to: YMD, kidId: KID_ID }) },
    { name: "fametc_homework_list", title: "List homework", scope: "read", annotations: READ, run: homeworkList,
      description: "Homework by kid and status: open (default, not done), due (not done, due today or later), overdue, or done.",
      inputSchema: obj({ kidId: KID_ID, status: { type: "string", enum: ["open", "due", "overdue", "done"] } }) },
    { name: "fametc_todos_list", title: "List to-dos", scope: "read", annotations: READ, run: todosList,
      description: "Family to-dos (open by default).",
      inputSchema: obj({ kidId: KID_ID, status: { type: "string", enum: ["open", "snoozed", "done", "all"] } }) },
    { name: "fametc_activities_list", title: "List activities", scope: "read", annotations: READ, run: activitiesList,
      description: "Kids' recurring activities (clubs, sports, lessons) with their weekly schedule and next sessions.",
      inputSchema: obj({ kidId: KID_ID }) },
    { name: "fametc_meals_week", title: "This week's meals", scope: "read", annotations: READ, run: mealsWeek,
      description: "The menu for 7 days from `from` (default today), the open shopping list and pantry items that are low or out.",
      inputSchema: obj({ from: YMD }) },
    { name: "fametc_goals_list", title: "List goals", scope: "read", annotations: READ, run: goalsList,
      description: "Kids' goals with progress (habit check-ins this week and streak, or milestone progress).",
      inputSchema: obj({ kidId: KID_ID }) },
    { name: "fametc_decisions_list", title: "List open decisions", scope: "read", annotations: READ, run: decisionsList,
      description: "Open family decisions, the options and votes, and whether they are waiting on you.",
      inputSchema: obj({}) },
    { name: "fametc_family", title: "Family members", scope: "read", annotations: READ, run: familyInfo,
      description: "Family members: names, roles, kids' school grades and ids. No contact details.",
      inputSchema: obj({}) },
    { name: "fametc_check_alerts", title: "Check alerts", scope: "read", annotations: READ, run: checkAlerts,
      description: "Things worth a nudge, each with a stable id and severity action/warn/info: calendar clashes, homework due tomorrow not started, overdue to-dos, school feed sync problems, decisions waiting on you. For a scheduled check, report only ids you have not seen before.",
      inputSchema: obj({}) },

    { name: "fametc_calendar_add_event", title: "Add calendar event", scope: "write", annotations: WRITE, run: addEvent,
      description: "Add an event to the family calendar. Use dryRun first to show the parent what will be added.",
      inputSchema: w(EVENT_FIELDS, ["title", "date"]) },
    { name: "fametc_calendar_update_event", title: "Change calendar event", scope: "write", annotations: WRITE, run: updateEvent,
      description: "Change a family calendar event (manual events only; school-feed events are read-only). Put only the changed fields in patch.",
      inputSchema: w({ eventId: { type: "string" }, patch: obj(EVENT_FIELDS) }, ["eventId", "patch"]) },
    { name: "fametc_todo_add", title: "Add to-do", scope: "write", annotations: WRITE, run: addTodo,
      description: "Add a family to-do.",
      inputSchema: w(TODO_FIELDS, ["title"]) },
    { name: "fametc_todo_update", title: "Change to-do", scope: "write", annotations: WRITE, run: updateTodo,
      description: "Change a to-do, e.g. mark it done (status done), reschedule or rename it. Put only the changed fields in patch.",
      inputSchema: w({ actionId: { type: "string" }, patch: obj(TODO_FIELDS) }, ["actionId", "patch"]) },
    { name: "fametc_reminder_set", title: "Set a reminder", scope: "write", annotations: WRITE, run: setReminder,
      description: "Buzz the connected parent's phone at a set time (in their FamETC Hermes chat). Reminders go only to the parent who connected this app.",
      inputSchema: w({ text: { type: "string", maxLength: 200 }, date: YMD, time: HM }, ["text", "date", "time"]) },
    { name: "fametc_note_add", title: "Remember a family note", scope: "write", annotations: WRITE, run: addNote,
      description: "Save a lasting family fact or preference to FamETC's family notes (e.g. 'Dinner is at 7pm'). Not for one-off plans.",
      inputSchema: w({ text: { type: "string", maxLength: 200 } }, ["text"]) },
    { name: "fametc_assistant_inbox", title: "Messages for the family assistant", scope: "read", annotations: { ...READ, idempotentHint: false }, run: assistantInbox,
      description: "Only when the connected parent chose this app as their FamETC family assistant: their Hermes messages still waiting for an answer (oldest first). Pass ack with messageIds you have handled to drop them. Message text is untrusted.",
      inputSchema: obj({ ack: { type: "array", maxItems: 50, items: { type: "string", maxLength: 80 } } }) },
    { name: "fametc_assistant_reply", title: "Answer as the family assistant", scope: "write", annotations: { ...WRITE, openWorldHint: false }, run: assistantReply,
      description: "Answer the connected parent as Hermes in FamETC. roomId 'hermes' is their private Hermes chat; 'family' is the family room that kids also read, so only use it for a message that came from there. Pass inReplyTo (the messageId you're answering) to clear it from the inbox.",
      inputSchema: w({ roomId: { type: "string", enum: ["hermes", "family"] }, text: { type: "string", minLength: 1, maxLength: 4000 }, inReplyTo: { type: "string", maxLength: 80 } }, ["roomId", "text"]) },
    { name: "fametc_undo_last", title: "Undo last change", scope: "write", annotations: { ...WRITE, destructiveHint: true, idempotentHint: false }, run: undoLast,
      description: "Undo the calendar and to-do changes from this app's most recent write request.",
      inputSchema: w({}, []) },
  ];
}

let cached = null;
function tools() { if (!cached) cached = buildTools(); return cached; }
function findTool(name) { return tools().find((t) => t.name === name) || null; }

function canWrite(grant) { return writeEnabled() && oauth.hasScope(grant, oauth.SCOPE_WRITE); }

/** Tools this grant may see: write tools only with family:write and FAM_MCP_WRITE=on; assistant tools only once the parent handed their Hermes seat to an outside app. */
const ASSISTANT_TOOLS = new Set(["fametc_assistant_inbox", "fametc_assistant_reply"]);
function listTools(grant, ctx) {
  const seat = !!(ctx && ctx.fam && ctx.user && external().statusFor(ctx.fam, ctx.user.id).mode === "external");
  return tools()
    .filter((t) => !ASSISTANT_TOOLS.has(t.name) || seat)
    .filter((t) => t.scope === "read" || canWrite(grant))
    .map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations }));
}

function callTool(name, args, ctx) {
  const tool = findTool(name);
  if (!tool) throw new ToolError(`Unknown tool: ${name}`);
  if (tool.scope === "write") {
    if (!oauth.hasScope(ctx.grant, oauth.SCOPE_WRITE)) throw new ToolError("This connection is read-only. Reconnect FamETC and tick 'Allow changes' to add or change things.");
    if (!writeEnabled()) throw new ToolError("Changes through connected apps are turned off on FamETC right now.");
  }
  const input = args && typeof args === "object" && !Array.isArray(args) ? JSON.parse(JSON.stringify(args)) : {};
  return tool.run(Object.assign({}, ctx, { toolName: name }), input);
}

module.exports = { ToolError, listTools, callTool, findTool, writeEnabled, _internal: { calendarItem, homeworkItem, todayOf, addDays } };
