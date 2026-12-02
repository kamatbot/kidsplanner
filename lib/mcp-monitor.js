"use strict";
/**
 * Alerts for fametc_check_alerts (docs/MCP-CONNECTOR.md). Mirrors RetireOdds'
 * check_alerts: every alert has a stable id, so a scheduled client can call
 * this repeatedly and report only ids it has not seen before.
 *
 * Built only from existing modules; nothing here writes.
 */
const crypto = require("crypto");
const familyContext = require("./family-context");
const homework = require("./homework");
const actions = require("./actions");
const decisions = require("./decisions");
const schoolApi = require("./school-api");

const CLASH_DAYS = 7;
const SEVERITY_ORDER = { action: 0, warn: 1, info: 2 };

const shortHash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex").slice(0, 16);

function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function minutes(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

// Two timed events on the same day overlap and share a kid or a driver.
function clashes(fam, user, today) {
  const sections = familyContext.buildFamilyContext(fam.id, {
    purpose: "calendar-management", actor: { type: "parent", userId: user.id, principalId: user.id },
    sections: ["calendar"], from: today, to: addDays(today, CLASH_DAYS - 1),
  }).sections || {};
  const timed = (sections.calendar && sections.calendar.items || [])
    .filter((e) => e.time && (!e.endDate || e.endDate === e.date))
    .map((e) => {
      const start = minutes(e.time);
      const end = minutes(e.endTime);
      return { e, start, end: end != null && end > start ? end : start + 60 };
    })
    .filter((x) => x.start != null);
  const names = new Map((fam.kids || []).map((k) => [k.id, k.name]));
  const out = [];
  for (let i = 0; i < timed.length; i += 1) {
    for (let j = i + 1; j < timed.length; j += 1) {
      const a = timed[i];
      const b = timed[j];
      if (a.e.date !== b.e.date || a.start >= b.end || b.start >= a.end) continue;
      const sameKid = a.e.kidId && a.e.kidId === b.e.kidId;
      const sameDriver = a.e.driverMemberId && a.e.driverMemberId === b.e.driverMemberId;
      if (!sameKid && !sameDriver) continue;
      const ids = [a.e.id, b.e.id].sort();
      const who = sameKid ? names.get(a.e.kidId) || "A kid" : `${a.e.driverName || "The same driver"} (driving)`;
      out.push({
        id: `clash:${shortHash(`${ids.join("|")}|${a.e.date}`)}`,
        severity: "warn",
        kind: "calendar_clash",
        date: a.e.date,
        summary: `${who} has two things at once on ${a.e.date} (${a.e.time} and ${b.e.time}).`,
        eventIds: ids,
      });
    }
  }
  return out;
}

function homeworkDueTomorrow(fam, today) {
  const tomorrow = addDays(today, 1);
  const names = new Map((fam.kids || []).map((k) => [k.id, k.name]));
  return homework.listForFamily(fam.id)
    .filter((h) => h.dueDate === tomorrow && (h.status === "todo" || !h.status))
    .map((h) => ({
      id: `homework-due-tomorrow:${h.id}`,
      severity: "warn",
      kind: "homework_not_started",
      date: tomorrow,
      summary: `${names.get(h.kidId) || "A kid"} has homework due tomorrow that isn't started.`,
      homeworkId: h.id,
      kidId: h.kidId || undefined,
    }));
}

function overdueTodos(fam, today) {
  return actions.listForFamily(fam.id, { statuses: ["open"] })
    .filter((a) => a.dueDate && a.dueDate < today)
    .map((a) => ({
      id: `todo-overdue:${a.id}`,
      severity: "warn",
      kind: "todo_overdue",
      date: a.dueDate,
      summary: `A to-do was due on ${a.dueDate} and is still open.`,
      actionId: a.id,
    }));
}

function schoolSync(fam) {
  const names = new Map((fam.kids || []).map((k) => [k.id, k.name]));
  let statuses = [];
  try { statuses = schoolApi.listStatus(fam.id); } catch (_) { statuses = []; }
  return statuses
    .filter((s) => s.connected && (s.lastError || s.paused))
    .map((s) => ({
      id: `school-sync:${s.kidId}:${shortHash(s.lastError || "paused")}`,
      severity: "action",
      kind: "school_sync_failed",
      summary: `${names.get(s.kidId) || "A kid"}'s school homework and timetable link needs attention in FamETC Settings.`,
      kidId: s.kidId,
    }));
}

function decisionsWaiting(fam, user, today) {
  const soon = addDays(today, 2);
  return decisions.listDecisions(fam.id)
    .filter((d) => d.status === "open" && !(d.responses || []).some((r) => r.userId === user.id))
    .map((d) => {
      const deadlineDay = d.deadline ? String(d.deadline).slice(0, 10) : null;
      return {
        id: `decision-waiting:${d.id}`,
        severity: deadlineDay && deadlineDay <= soon ? "action" : "info",
        kind: "decision_waiting_on_you",
        date: deadlineDay || undefined,
        summary: deadlineDay ? `A family decision is waiting on your answer (deadline ${deadlineDay}).` : "A family decision is waiting on your answer.",
        decisionId: d.id,
      };
    });
}

function alertsFor(fam, user, { today }) {
  const parts = [
    () => schoolSync(fam),
    () => decisionsWaiting(fam, user, today),
    () => clashes(fam, user, today),
    () => homeworkDueTomorrow(fam, today),
    () => overdueTodos(fam, today),
  ];
  const alerts = [];
  for (const part of parts) {
    try { alerts.push(...part()); } catch (error) { console.warn(`[mcp-monitor] ${error.message}`); }
  }
  alerts.sort((a, b) => (SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]) || String(a.date || "").localeCompare(String(b.date || "")) || a.id.localeCompare(b.id));
  return { checkedAt: new Date().toISOString(), today, count: alerts.length, alerts: alerts.slice(0, 100) };
}

module.exports = { alertsFor };
