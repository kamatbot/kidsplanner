/* ==========================================================================
   School Day Today Surface (window.FamSchoolDayToday)
   Greeting + Full day shortcut + parent School status link,
   single prioritized Decision hero card, Pending Homework (max 3),
   and Today's upcoming plans list.
   ========================================================================== */
(function (root) {
  "use strict";

  let schoolSummary = null;
  let schoolSummaryState = "idle"; // idle | loading | ready | error
  let schoolSummaryScope = "";
  let pickupBusyId = null;
  let pickupError = "";
  let actionBusyId = null;

  function escHtml(v) {
    if (typeof root.esc === "function") return root.esc(v);
    return String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function isKid() {
    return typeof root.isKidSession === "function" ? root.isKidSession() : false;
  }

  function todayIsoDate() {
    if (typeof root.isoDate === "function") return root.isoDate(new Date());
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function parseDate(ymd) {
    if (typeof root.parseIso === "function") return root.parseIso(ymd);
    return new Date(`${ymd}T00:00:00`);
  }

  function formatTime12(t) {
    if (!t) return "";
    if (typeof root.fmt12 === "function") return root.fmt12(t);
    const [h, m] = String(t).split(":").map(Number);
    if (!Number.isFinite(h)) return t;
    const ampm = h >= 12 ? "pm" : "am";
    return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${ampm}`;
  }

  function formatAgo(iso) {
    if (!iso) return "";
    if (typeof root.timeAgo === "function") return root.timeAgo(iso);
    const ms = Date.now() - Date.parse(iso);
    if (!Number.isFinite(ms) || ms < 60000) return "just now";
    const mins = Math.round(ms / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.round(hrs / 24)}d ago`;
  }

  function firstName() {
    const own = (typeof root.ownName === "function" && root.ownName()) || root.sessionUser?.name || "";
    return own.trim().split(/\s+/)[0] || "there";
  }

  function greetingText(now) {
    const h = now.getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }

  function kidName(kidId) {
    if (typeof root.kidNameFor === "function") return root.kidNameFor(kidId);
    const k = (root.currentFamily?.kids || []).find((x) => x.id === kidId);
    return k ? k.name : "";
  }

  function kidColor(kidId) {
    if (typeof root.kidColorFor === "function") return root.kidColorFor(kidId) || "var(--sd-violet)";
    const k = (root.currentFamily?.kids || []).find((x) => x.id === kidId);
    return (k && k.color) || "var(--sd-violet)";
  }

  function memberFirstName(userId) {
    if (!userId) return "";
    if (root.sessionUser && root.sessionUser.id === userId) return firstName();
    if (typeof root.resolveDriverNameFromCurrentFamily === "function") {
      const n = root.resolveDriverNameFromCurrentFamily(userId);
      if (n) return n.split(/\s+/)[0];
    }
    const parents = root.currentFamily?.parents || [];
    const p = parents.find((x) => x && x.id === userId);
    return p && p.name ? p.name.trim().split(/\s+/)[0] : "Parent";
  }

  function isTimetableEvent(ev) {
    if (!ev) return false;
    return ev.sourceType === "timetable" || (ev.notes === "Timetable" && ev.category === "school");
  }

  function isPickupEvent(ev) {
    if (!ev) return false;
    if (ev.category === "pickup" || ev.driverMemberId) return true;
    return /\b(pick\s*-?\s*up|drop\s*-?\s*off)\b/i.test(String(ev.title || ""));
  }

  function sourceLabelForHomework(source) {
    if (["school", "school-portal", "school-api"].includes(source)) return "St Andrews";
    if (source === "ai") return "Photo";
    return "Family";
  }

  function subjectVariant(subject) {
    const s = String(subject || "").toLowerCase();
    if (s.includes("math")) return "s-maths";
    if (s.includes("eng") || s.includes("read") || s.includes("lit")) return "s-english";
    if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phys")) return "s-science";
    if (s.includes("art") || s.includes("music") || s.includes("drama")) return "s-art";
    return "s-english";
  }

  function subjectIcon(subject) {
    const variant = subjectVariant(subject);
    if (variant === "s-maths") {
      return '<svg width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="4" width="18" height="24" rx="4"/><path d="M11 9h10M11 16h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4-4v4"/></svg>';
    }
    if (variant === "s-science") {
      return '<svg width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="16" r="8"/><path d="M8 14c-4 5 2 10 10 6s10-9 2-9"/></svg>';
    }
    if (variant === "s-art") {
      return '<svg width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 26l2-7L22 5l5 5-14 14z"/><path d="M19 8l5 5"/></svg>';
    }
    return '<svg width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7q6-2 11 2 5-4 11-2v18q-5-2-11 2-5-4-11-2zM16 9v17"/></svg>';
  }

  function dueLabelForHomework(dueDate, todayIso) {
    if (!dueDate) return { short: "No date", full: "No due date", cls: "" };
    if (dueDate < todayIso) {
      const full = parseDate(dueDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
      return { short: "Overdue", full: `Overdue, due ${full}`, cls: "is-overdue" };
    }
    if (dueDate === todayIso) {
      const full = parseDate(dueDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
      return { short: "Today", full: `Due today, ${full}`, cls: "is-now" };
    }
    const tomorrow = new Date(parseDate(todayIso).getTime() + 86400000);
    const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
    const full = parseDate(dueDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    if (dueDate === tomorrowIso) {
      return { short: "Tomorrow", full: `Due tomorrow, ${full}`, cls: "" };
    }
    const short = parseDate(dueDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return { short, full: `Due ${full}`, cls: "" };
  }

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
    }, opts));
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  async function loadSchoolSummary(force = false) {
    if (isKid() || !root.sessionUser || !root.currentFamily) return null;
    const scope = `${root.sessionUser.id}:${root.currentFamily.id}`;
    if (!force && schoolSummaryScope === scope && (schoolSummaryState === "loading" || schoolSummaryState === "ready")) {
      return schoolSummary;
    }
    schoolSummaryScope = scope;
    schoolSummaryState = "loading";
    try {
      const data = await apiJson("/api/school/summary", { method: "GET" });
      if (schoolSummaryScope !== scope) return null;
      schoolSummary = data;
      schoolSummaryState = "ready";
      if (root.FamSchoolDayNav?.getCurrentTab?.() === "today") render();
      return schoolSummary;
    } catch (e) {
      if (schoolSummaryScope !== scope) return null;
      schoolSummaryState = "error";
      return null;
    }
  }

  function schoolStatusLinkHtml(now) {
    if (isKid()) return "";
    const schoolSyncEnabled = !root.currentFamily || root.currentFamily.schoolSync !== false;
    const children = Array.isArray(schoolSummary?.children) ? schoolSummary.children : [];
    const hasFeeds = children.some((c) => c.connected);
    const hasError = children.some((c) => c.status === "error");
    const hasStale = children.some((c) => {
      if (!c.connected || c.status === "paused") return false;
      if (!c.lastSuccessAt) return true;
      const ms = Date.parse(c.lastSuccessAt);
      return Number.isFinite(ms) && (now.getTime() - ms > 24 * 3600 * 1000);
    });

    if (schoolSummaryState === "error") {
      return `<button type="button" class="sd-sync-link is-warn" data-sd-today-action="school">School status unavailable · Check</button>`;
    }
    if (hasError) {
      return `<button type="button" class="sd-sync-link is-warn" data-sd-today-action="school">School sync needs attention</button>`;
    }
    if (hasStale) {
      return `<button type="button" class="sd-sync-link is-warn" data-sd-today-action="school">School sync may be stale</button>`;
    }
    if (!hasFeeds) {
      if (!schoolSyncEnabled) return "";
      const subsCount = root.schoolFeedsInfo?.subscriptions?.length || schoolSummary?.calendars?.length || 0;
      if (subsCount > 0) {
        return `<button type="button" class="sd-sync-link" data-sd-today-action="school">School calendars active</button>`;
      }
      return `<button type="button" class="sd-sync-link is-warn" data-sd-today-action="school">Connect school</button>`;
    }

    const latest = children
      .map((c) => c.lastSuccessAt)
      .filter(Boolean)
      .sort()
      .pop();
    const label = latest ? `School synced ${formatAgo(latest)}` : "School connected";
    return `<button type="button" class="sd-sync-link" data-sd-today-action="school">${escHtml(label)}</button>`;
  }

  function scopedTodayEvents(todayIso) {
    const events = typeof root.allEvents === "function" ? root.allEvents() : [];
    const kid = isKid();
    const myKidId = root.sessionUser?.kidId;
    return events
      .filter((ev) => {
        if (!ev) return false;
        if (isTimetableEvent(ev)) return false;
        const start = ev.date || "";
        const end = ev.endDate || start;
        if (!(start <= todayIso && end >= todayIso)) return false;
        if (kid && ev.kidId != null && ev.kidId !== myKidId) return false;
        return true;
      })
      .sort((a, b) => {
        const ta = a.time || "99:99";
        const tb = b.time || "99:99";
        return ta.localeCompare(tb) || String(a.title || "").localeCompare(String(b.title || ""));
      });
  }

  function scopedOpenHomework(todayIso) {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const kid = isKid();
    const myKidId = root.sessionUser?.kidId;
    return items
      .filter((h) => h && h.status !== "done" && (!kid || h.kidId === myKidId))
      .slice()
      .sort((a, b) => {
        const aOver = a.dueDate && a.dueDate < todayIso ? 0 : 1;
        const bOver = b.dueDate && b.dueDate < todayIso ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        return String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")) ||
          String(a.dueTime || "99:99").localeCompare(String(b.dueTime || "99:99")) ||
          String(a.title || "").localeCompare(String(b.title || ""));
      });
  }

  function scopedUrgentActions(todayIso) {
    const actions = Array.isArray(root.todayActionItems) ? root.todayActionItems : [];
    const kid = isKid();
    const myKidId = root.sessionUser?.kidId;
    return actions
      .filter((a) => {
        if (!a || a.status !== "open") return false;
        if (kid) {
          return a.assigneeType === "kid" && a.assigneeId === myKidId;
        }
        return !a.dueDate || a.dueDate <= todayIso;
      })
      .sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
  }

  function pickupArtSvg() {
    return `<div class="sd-hero-art" aria-hidden="true">
      <svg viewBox="0 0 220 150" fill="none">
        <ellipse cx="112" cy="126" rx="68" ry="10" fill="#21885e" opacity="0.22"/>
        <circle cx="112" cy="76" r="46" fill="#fffdf1" stroke="#153b34" stroke-width="3.6"/>
        <path d="M112 52l19 13-7 22h-24l-7-22z" fill="#153b34"/>
        <path d="M112 52V30M131 65l18-10M124 87l14 17M100 87l-14 17M93 65L75 55" stroke="#153b34" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
    </div>`;
  }

  function buildDecisionHero(todayIso, now) {
    const nowHM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const eventsToday = scopedTodayEvents(todayIso);
    const openHw = scopedOpenHomework(todayIso);
    const urgentActions = scopedUrgentActions(todayIso);
    const movedToday = eventsToday.find((ev) => ev.previousStart);
    const kid = isKid();

    // 1. Unresolved urgent action / schedule change today
    if (movedToday) {
      const when = movedToday.time ? formatTime12(movedToday.time) : "Today";
      return `
        <section class="sd-hero sd-hero-urgent" aria-label="Schedule change today">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>Time changed</div>
            <h2>${escHtml(movedToday.title)}</h2>
            <div class="sd-hero-meta">
              <span>${escHtml(when)}${movedToday.location ? ` · ${escHtml(movedToday.location)}` : ""}</span>
              ${movedToday.kidId ? `<span>${escHtml(kidName(movedToday.kidId))}</span>` : ""}
            </div>
            <div class="sd-hero-actions">
              <button type="button" class="sd-btn-dark" data-sd-open-event="${escHtml(movedToday.id)}">Check event</button>
            </div>
          </div>
        </section>`;
    }

    const urgentDueToday = urgentActions.find((a) => a.dueDate && a.dueDate <= todayIso);
    if (urgentDueToday) {
      const busy = actionBusyId === urgentDueToday.id;
      const canDone = !kid || (urgentDueToday.assigneeType === "kid" && urgentDueToday.assigneeId === root.sessionUser?.kidId);
      const isHw = urgentDueToday.sourceType === "homework" && urgentDueToday.sourceId;
      return `
        <section class="sd-hero sd-hero-urgent" aria-label="Urgent action today">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>${urgentDueToday.dueDate < todayIso ? "Overdue action" : "Due today"}</div>
            <h2>${escHtml(urgentDueToday.title)}</h2>
            <div class="sd-hero-meta">
              ${urgentDueToday.dueTime ? `<span>${escHtml(formatTime12(urgentDueToday.dueTime))}</span>` : ""}
              ${urgentDueToday.kidId ? `<span>For ${escHtml(kidName(urgentDueToday.kidId))}</span>` : ""}
            </div>
            <div class="sd-hero-actions">
              ${isHw ? `<button type="button" class="sd-btn-dark" data-sd-open-hw="${escHtml(urgentDueToday.sourceId)}">Open assignment</button>`
                : (canDone ? `<button type="button" class="sd-btn-dark" data-sd-complete-action="${escHtml(urgentDueToday.id)}" ${busy ? "disabled" : ""}>${busy ? "Saving…" : "Mark done"}</button>` : "")}
              <button type="button" class="sd-btn-outline" data-sd-today-action="calendar">Full day</button>
            </div>
          </div>
        </section>`;
    }

    // 2. Unclaimed pickup event today
    const unclaimedPickup = eventsToday.find((ev) => isPickupEvent(ev) && !ev.driverMemberId && (!ev.endTime || ev.endTime >= nowHM));
    if (unclaimedPickup) {
      const busy = pickupBusyId === unclaimedPickup.id;
      const who = unclaimedPickup.kidId ? kidName(unclaimedPickup.kidId) : "the kids";
      const when = unclaimedPickup.time ? formatTime12(unclaimedPickup.time) : "Today";
      return `
        <section class="sd-hero sd-hero-pickup" aria-label="Pickup decision">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>${escHtml(when)} · Who’s picking ${escHtml(who)} up?</div>
            <h2>${escHtml(unclaimedPickup.title)}</h2>
            <div class="sd-hero-meta">
              ${unclaimedPickup.location ? `<span>${escHtml(unclaimedPickup.location)}</span>` : ""}
              <span>No driver claimed yet</span>
            </div>
            ${pickupError ? `<div class="sd-hero-alert" role="alert">${escHtml(pickupError)}</div>` : ""}
            <div class="sd-hero-actions">
              ${!kid ? `<button type="button" class="sd-btn-dark" data-sd-pickup-claim="${escHtml(unclaimedPickup.id)}" ${busy ? "disabled" : ""}>${busy ? "Claiming…" : "I’ll pick up"}</button>` : ""}
              <button type="button" class="sd-btn-plain" data-sd-open-event="${escHtml(unclaimedPickup.id)}">Details</button>
            </div>
          </div>
          ${pickupArtSvg()}
        </section>`;
    }

    // 3. Confirmed pickup today OR next unhandled commitment today
    const claimedPickup = eventsToday.find((ev) => isPickupEvent(ev) && ev.driverMemberId && (!ev.endTime || ev.endTime >= nowHM));
    if (claimedPickup) {
      const busy = pickupBusyId === claimedPickup.id;
      const isMine = root.sessionUser && claimedPickup.driverMemberId === root.sessionUser.id;
      const driverFirst = claimedPickup.driverName
        ? claimedPickup.driverName.split(/\s+/)[0]
        : memberFirstName(claimedPickup.driverMemberId);
      const when = claimedPickup.time ? formatTime12(claimedPickup.time) : "Today";
      return `
        <section class="sd-hero sd-hero-pickup" aria-label="Pickup confirmed">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>${escHtml(when)} · Pickup covered</div>
            <h2>${isMine ? "You’re picking up" : `${escHtml(driverFirst)} is picking up`}</h2>
            <div class="sd-hero-meta">
              <span>${escHtml(claimedPickup.title)}</span>
              ${claimedPickup.location ? `<span>· ${escHtml(claimedPickup.location)}</span>` : ""}
            </div>
            ${pickupError ? `<div class="sd-hero-alert" role="alert">${escHtml(pickupError)}</div>` : ""}
            <div class="sd-hero-actions">
              ${!kid && isMine ? `<button type="button" class="sd-btn-outline" data-sd-pickup-release="${escHtml(claimedPickup.id)}" ${busy ? "disabled" : ""}>${busy ? "Updating…" : "Release pickup"}</button>` : ""}
              <button type="button" class="sd-btn-plain" data-sd-open-event="${escHtml(claimedPickup.id)}">Open event</button>
            </div>
          </div>
          ${pickupArtSvg()}
        </section>`;
    }

    const nextCommitment = eventsToday.find((ev) => !ev.time || (ev.endTime || ev.time) >= nowHM);
    if (nextCommitment) {
      const when = nextCommitment.time ? formatTime12(nextCommitment.time) : "All day";
      return `
        <section class="sd-hero sd-hero-event" aria-label="Next plan today">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>Next today · ${escHtml(when)}</div>
            <h2>${escHtml(nextCommitment.title)}</h2>
            <div class="sd-hero-meta">
              ${nextCommitment.location ? `<span>${escHtml(nextCommitment.location)}</span>` : ""}
              ${nextCommitment.kidId ? `<span>${escHtml(kidName(nextCommitment.kidId))}</span>` : "<span>Whole family</span>"}
            </div>
            <div class="sd-hero-actions">
              <button type="button" class="sd-btn-fill" data-sd-open-event="${escHtml(nextCommitment.id)}">Open event</button>
              <button type="button" class="sd-btn-soft" data-sd-today-action="calendar">Full day</button>
            </div>
          </div>
        </section>`;
    }

    // 4. First unfinished assignment
    if (openHw.length > 0) {
      const topHw = openHw[0];
      const due = dueLabelForHomework(topHw.dueDate, todayIso);
      const owner = kidName(topHw.kidId);
      return `
        <section class="sd-hero sd-hero-homework" aria-label="Next homework">
          <div class="sd-hero-body">
            <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>Next assignment · ${escHtml(due.short)}</div>
            <h2>${escHtml(topHw.title)}</h2>
            <div class="sd-hero-meta">
              ${owner && !kid ? `<span>${escHtml(owner)}</span>` : ""}
              ${topHw.subject ? `<span>${escHtml(topHw.subject)}</span>` : ""}
              <span>${escHtml(sourceLabelForHomework(topHw.source))}</span>
            </div>
            <div class="sd-hero-actions">
              <button type="button" class="sd-btn-fill" data-sd-open-hw="${escHtml(topHw.id)}">Open assignment</button>
              <button type="button" class="sd-btn-soft" data-sd-today-action="homework">All homework</button>
            </div>
          </div>
        </section>`;
    }

    // Calm fallback when today is genuinely clear
    return `
      <section class="sd-hero sd-hero-calm" aria-label="Today summary">
        <div class="sd-hero-body">
          <div class="sd-hero-kicker"><span class="sd-hero-kicker-dot" aria-hidden="true"></span>All clear</div>
          <h2>Nothing urgent right now</h2>
          <div class="sd-hero-meta"><span>Your family schedule and homework are up to date.</span></div>
          <div class="sd-hero-actions">
            <button type="button" class="sd-btn-soft" data-sd-today-action="calendar">Open calendar</button>
          </div>
        </div>
      </section>`;
  }

  function homeworkSectionHtml(todayIso) {
    const loadState = root.homeworkLoadState || "idle";
    const open = scopedOpenHomework(todayIso);
    const total = open.length;
    const preview = open.slice(0, 3);
    const kid = isKid();

    let bodyHtml = "";
    if (loadState === "error" && !open.length) {
      bodyHtml = `
        <div class="sd-error-box" role="alert">
          <span>Couldn't check homework</span>
          <button type="button" class="sd-btn-outline" data-sd-retry-hw="1">Retry</button>
        </div>`;
    } else if (loadState === "loading" && !open.length) {
      bodyHtml = `<div class="sd-empty">Checking homework…</div>`;
    } else if (!preview.length) {
      bodyHtml = `<div class="sd-empty">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>
        <span>No open homework</span>
      </div>`;
    } else {
      bodyHtml = `<div class="sd-list">${preview.map((item) => {
        const due = dueLabelForHomework(item.dueDate, todayIso);
        const child = kidName(item.kidId);
        const color = kidColor(item.kidId);
        const subject = item.subject || "Homework";
        const src = sourceLabelForHomework(item.source);
        const aria = `${item.title}${!kid && child ? `, ${child}` : ""}, ${subject}, ${due.full}`;
        return `<button type="button" class="sd-assignment" data-sd-open-hw="${escHtml(item.id)}" aria-label="${escHtml(aria)}">
          <span class="sd-subject ${subjectVariant(item.subject)}">${subjectIcon(item.subject)}</span>
          <span class="sd-item-text">
            <strong>${escHtml(item.title)}</strong>
            <small>
              ${!kid && child ? `<span class="sd-mobile-kid">${escHtml(child)} · </span>` : ""}
              <span>${escHtml(subject)}</span>
              <span>· ${escHtml(src)}</span>
            </small>
          </span>
          ${!kid && child ? `<span class="sd-owner"><span class="sd-kid-dot" style="--kid-color:${escHtml(color)}" aria-hidden="true"></span>${escHtml(child)}</span>` : ""}
          <span class="sd-due ${due.cls}">${escHtml(due.short)}</span>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>`;
      }).join("")}</div>`;
    }

    return `
      <section aria-labelledby="sd-today-hw-heading">
        <div class="sd-section-head">
          <div class="sd-section-head-left">
            <h2 id="sd-today-hw-heading">Homework</h2>
            ${loadState !== "error" ? `<span class="sd-count" aria-label="${total} unfinished">${total}</span>` : ""}
          </div>
          <button type="button" class="sd-link" data-sd-today-action="homework">All homework ›</button>
        </div>
        ${bodyHtml}
      </section>`;
  }

  function plansSectionHtml(todayIso) {
    const events = scopedTodayEvents(todayIso);
    const kid = isKid();

    const bodyHtml = events.length
      ? `<div class="sd-list">${events.map((ev) => {
          const when = ev.time ? formatTime12(ev.time) : "All day";
          const color = ev.kidId ? kidColor(ev.kidId) : "var(--sd-violet)";
          const place = ev.location || (ev.notes && !String(ev.notes).startsWith("Import warning") ? ev.notes : "");
          const driver = ev.driverName
            ? ev.driverName.split(/\s+/)[0]
            : (ev.driverMemberId ? memberFirstName(ev.driverMemberId) : "");
          const subParts = [];
          if (place) subParts.push(place);
          if (driver) subParts.push(`${driver} picking up`);
          if (ev.sourceLabel) subParts.push(ev.sourceLabel);
          else if (!kid && ev.kidId) subParts.push(kidName(ev.kidId));
          return `<button type="button" class="sd-event-row" data-sd-open-event="${escHtml(ev.id)}" data-sd-event-occ="${escHtml(ev.occurrenceDate || ev.date || todayIso)}">
            <span class="sd-when">${escHtml(when)}</span>
            <span class="sd-event-line" style="--event-color:${escHtml(color)}" aria-hidden="true"></span>
            <span class="sd-item-text">
              <strong>${escHtml(ev.title)}</strong>
              ${subParts.length ? `<small>${escHtml(subParts.join(" · "))}</small>` : ""}
            </span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </button>`;
        }).join("")}</div>`
      : `<div class="sd-empty">
          <span>Nothing else scheduled today.</span>
          <button type="button" class="sd-link" data-sd-today-action="add-event">+ Add event</button>
        </div>`;

    return `
      <section aria-labelledby="sd-today-plans-heading">
        <div class="sd-section-head">
          <div class="sd-section-head-left">
            <h2 id="sd-today-plans-heading">Today’s plans</h2>
            <span class="sd-count">${events.length}</span>
          </div>
          <button type="button" class="sd-link" data-sd-today-action="calendar">Full day ›</button>
        </div>
        ${bodyHtml}
      </section>`;
  }

  async function handlePickup(eventId, action) {
    if (!eventId || pickupBusyId) return;
    pickupBusyId = eventId;
    pickupError = "";
    render();
    try {
      const res = await apiJson(`/api/calendar/events/${encodeURIComponent(eventId)}/pickup`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      if (res && res.event && typeof root.getEvents === "function" && typeof root.saveEvents === "function") {
        const list = root.getEvents();
        const idx = list.findIndex((e) => e && e.id === res.event.id);
        if (idx >= 0) {
          list[idx] = Object.assign({}, list[idx], res.event);
          root.saveEvents(list);
        } else {
          root.saveEvents(list.concat([res.event]));
        }
      }
      root.toast?.(action === "claim" ? "Pickup claimed." : "Pickup released.");
      root.FamCalendar?.render?.();
      root.FamChat?.refresh?.();
      if (typeof root.pollChatMessages === "function") root.pollChatMessages();
    } catch (err) {
      if (err.status === 409 && err.body && err.body.event && typeof root.getEvents === "function" && typeof root.saveEvents === "function") {
        const list = root.getEvents();
        const idx = list.findIndex((e) => e && e.id === err.body.event.id);
        if (idx >= 0) {
          list[idx] = Object.assign({}, list[idx], err.body.event);
          root.saveEvents(list);
        }
      }
      pickupError = err.message || "Could not update pickup.";
      root.toast?.(pickupError);
    } finally {
      pickupBusyId = null;
      render();
    }
  }

  async function handleCompleteAction(actionId) {
    if (!actionId || actionBusyId) return;
    actionBusyId = actionId;
    render();
    try {
      if (typeof root.completeTodayAction === "function") {
        await root.completeTodayAction(actionId);
      } else {
        await apiJson(`/api/actions/${encodeURIComponent(actionId)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "done" }),
        });
        await root.loadFamilyActions?.();
      }
    } catch (err) {
      root.toast?.(err.message || "Could not complete action.");
    } finally {
      actionBusyId = null;
      render();
    }
  }

  function openEventFromToday(eventId, occDate) {
    if (typeof root.FamCalendar?.openEvent === "function") {
      root.FamCalendar.openEvent(eventId, occDate);
      return;
    }
    if (typeof root.showDetail === "function") {
      root.showDetail(eventId, occDate);
    } else {
      root.FamSchoolDayNav?.switchTab?.("calendar");
    }
  }

  function openHomeworkFromToday(homeworkId) {
    if (typeof root.FamSchoolDayHomework?.openDetail === "function") {
      root.FamSchoolDayNav?.switchTab?.("homework");
      root.FamSchoolDayHomework.openDetail(homeworkId);
      return;
    }
    root.FamSchoolDayNav?.switchTab?.("homework");
    root.openHomeworkDetail?.(homeworkId);
  }

  function render() {
    const container = document.getElementById("sd-today-root");
    if (!container || !root.sessionUser) return;

    if (!isKid() && root.currentFamily && schoolSummaryState === "idle") {
      loadSchoolSummary();
    }

    const now = new Date();
    const todayIso = todayIsoDate();
    const dateLabel = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

    container.innerHTML = `
      <header class="sd-greet">
        <h1>
          <svg class="sd-sun" viewBox="0 0 50 50" aria-hidden="true">
            <g stroke="#f4a02c" stroke-width="3.2" stroke-linecap="round">
              <path d="M25 3v4"/><path d="M25 43v4"/><path d="M3 25h4"/><path d="M43 25h4"/>
              <path d="M9.4 9.4l2.9 2.9"/><path d="M37.7 37.7l2.9 2.9"/><path d="M40.6 9.4l-2.9 2.9"/><path d="M12.3 37.7l-2.9 2.9"/>
            </g>
            <circle cx="25" cy="25" r="14" fill="#ffcc4d"/>
            <path d="M20 21v2m10-2v2m-8 5q3 4 6 0" stroke="#5b3926" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          </svg>
          <span>${escHtml(greetingText(now))}, ${escHtml(firstName())}</span>
        </h1>
        <button type="button" class="sd-date-btn" data-sd-today-action="full-day">
          <span>${escHtml(dateLabel)} · Full day</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
        ${schoolStatusLinkHtml(now)}
      </header>
      ${buildDecisionHero(todayIso, now)}
      ${homeworkSectionHtml(todayIso)}
      ${plansSectionHtml(todayIso)}
    `;

    container.querySelectorAll("[data-sd-today-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.sdTodayAction;
        if (act === "full-day" || act === "calendar") {
          if (typeof root.FamCalendar?.openDay === "function") {
            root.FamSchoolDayNav?.switchTab?.("calendar");
            root.FamCalendar.openDay(todayIso);
          } else {
            root.FamSchoolDayNav?.switchTab?.("calendar");
          }
        } else if (act === "school") {
          root.FamSchoolDayNav?.switchTab?.("school");
        } else if (act === "homework") {
          root.FamSchoolDayNav?.switchTab?.("homework");
        } else if (act === "add-event") {
          if (typeof root.FamCalendar?.openCreateFromChat === "function") root.FamCalendar.openCreateFromChat({ date: todayIso });
          else root.openAddEventModal?.(todayIso);
        }
      });
    });

    container.querySelectorAll("[data-sd-pickup-claim]").forEach((btn) => {
      btn.addEventListener("click", () => handlePickup(btn.dataset.sdPickupClaim, "claim"));
    });
    container.querySelectorAll("[data-sd-pickup-release]").forEach((btn) => {
      btn.addEventListener("click", () => handlePickup(btn.dataset.sdPickupRelease, "release"));
    });
    container.querySelectorAll("[data-sd-complete-action]").forEach((btn) => {
      btn.addEventListener("click", () => handleCompleteAction(btn.dataset.sdCompleteAction));
    });
    container.querySelectorAll("[data-sd-open-event]").forEach((btn) => {
      btn.addEventListener("click", () => openEventFromToday(btn.dataset.sdOpenEvent, btn.dataset.sdEventOcc));
    });
    container.querySelectorAll("[data-sd-open-hw]").forEach((btn) => {
      btn.addEventListener("click", () => openHomeworkFromToday(btn.dataset.sdOpenHw));
    });
    container.querySelector("[data-sd-retry-hw]")?.addEventListener("click", () => {
      root.loadHomework?.().then(() => {
        render();
        root.FamSchoolDayNav?.refreshHomeworkBadge?.();
      });
    });
  }

  function clear() {
    schoolSummary = null;
    schoolSummaryState = "idle";
    schoolSummaryScope = "";
    pickupBusyId = null;
    pickupError = "";
    actionBusyId = null;
  }

  root.FamSchoolDayToday = {
    render,
    clear,
    loadSchoolSummary,
    claimPickup: (id) => handlePickup(id, "claim"),
    releasePickup: (id) => handlePickup(id, "release"),
  };
})(typeof window !== "undefined" ? window : globalThis);
