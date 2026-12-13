/* ==========================================================================
   School Day Homework Surface (window.FamSchoolDayHomework)
   Due groups (Overdue, Today, Tomorrow, Upcoming), adult per-child filters,
   Completed toggle, role-enforced completion & steps with optimistic revert +
   inline retry, Celebrate-once + Tell the family, Schedule study time, and
   Share in family chat.
   ========================================================================== */
(function (root) {
  "use strict";

  let selectedKidId = null; // null = Everyone
  let selectedSubject = "";
  let showCompleted = false;
  let selectedId = null;
  let inlineError = null; // { homeworkId, message, retryFn }
  let pendingIds = new Set();
  let celebratingId = null;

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

  function addDaysIso(ymd, delta) {
    const dt = parseDate(ymd);
    dt.setDate(dt.getDate() + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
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
    return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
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

  function sourceLabel(source) {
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

  function isSafeHttps(url) {
    if (typeof root.newsUrlIsHttps === "function") return root.newsUrlIsHttps(url);
    try {
      return new URL(String(url || "")).protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  function dueInfo(item, todayIso, tomorrowIso) {
    if (!item.dueDate) {
      return { group: "Upcoming", short: "No date", full: "No due date", cls: "" };
    }
    const fullDate = parseDate(item.dueDate).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    if (item.status === "done") {
      const short = parseDate(item.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { group: "Completed", short: `Done · ${short}`, full: `Completed, originally due ${fullDate}`, cls: "is-ok" };
    }
    if (item.dueDate < todayIso) {
      const short = parseDate(item.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { group: "Overdue", short: `Overdue · ${short}`, full: `Overdue, due ${fullDate}`, cls: "is-overdue" };
    }
    if (item.dueDate === todayIso) {
      return { group: "Today", short: "Today", full: `Due today, ${fullDate}`, cls: "is-now" };
    }
    if (item.dueDate === tomorrowIso) {
      return { group: "Tomorrow", short: "Tomorrow", full: `Due tomorrow, ${fullDate}`, cls: "" };
    }
    const short = parseDate(item.dueDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return { group: "Upcoming", short, full: `Due ${fullDate}`, cls: "" };
  }

  function filteredItems() {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const kid = isKid();
    const myKidId = root.sessionUser?.kidId;
    const effectiveKidId = kid ? myKidId : selectedKidId;

    return items
      .filter((item) => {
        if (!item) return false;
        if (effectiveKidId && item.kidId !== effectiveKidId) return false;
        if (selectedSubject && item.subject !== selectedSubject) return false;
        if (showCompleted) return item.status === "done";
        return item.status !== "done";
      })
      .slice()
      .sort((a, b) => {
        if (showCompleted) {
          return String(b.updatedAt || b.dueDate || "").localeCompare(String(a.updatedAt || a.dueDate || ""));
        }
        return String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")) ||
          String(a.dueTime || "99:99").localeCompare(String(b.dueTime || "99:99")) ||
          String(a.title || "").localeCompare(String(b.title || ""));
      });
  }

  function groupItems(items, todayIso, tomorrowIso) {
    if (showCompleted) {
      return items.length ? [{ title: "Completed", overdue: false, items }] : [];
    }
    const order = ["Overdue", "Today", "Tomorrow", "Upcoming"];
    const map = new Map(order.map((name) => [name, []]));
    for (const item of items) {
      const info = dueInfo(item, todayIso, tomorrowIso);
      map.get(info.group).push(item);
    }
    return order
      .map((name) => ({ title: name, overdue: name === "Overdue", items: map.get(name) }))
      .filter((g) => g.items.length > 0);
  }

  function allSubjects() {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const kid = isKid();
    const myKidId = root.sessionUser?.kidId;
    const effectiveKidId = kid ? myKidId : selectedKidId;
    const set = new Set();
    for (const item of items) {
      if (!item || !item.subject) continue;
      if (effectiveKidId && item.kidId !== effectiveKidId) continue;
      set.add(item.subject);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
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

  function syncItemInStore(updated) {
    if (!updated || !Array.isArray(root.homeworkItems)) return;
    const idx = root.homeworkItems.findIndex((h) => h && h.id === updated.id);
    if (idx >= 0) root.homeworkItems[idx] = updated;
    root.FamSchoolDayNav?.refreshHomeworkBadge?.();
    root.FamSchoolDayToday?.render?.();
    root.FamCalendar?.render?.();
  }

  function celebrateOnce(item) {
    if (!item || celebratingId === item.id) return;
    celebratingId = item.id;
    const reduced = root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (!reduced && typeof root.celebrateHomeworkDone === "function") {
      root.celebrateHomeworkDone();
    }
    const kidFirst = (root.ownName?.() || root.sessionUser?.name || "").split(/\s+/)[0] || "Nice work";
    const bodyHtml = `
      <div class="sd-hw-celebrate">
        <img src="/img/stickers/dancing-dino.png" alt="Celebration dinosaur" width="116" height="116" style="border-radius:18px">
        <p style="font-size:16px;font-weight:600;margin:0">${escHtml(item.title)} is done.</p>
        <p style="font-size:14px;color:var(--sd-muted);margin:0">Great focus, ${escHtml(kidFirst)}.</p>
        <button type="button" class="sd-btn-fill sd-wide" data-sd-hw-tell-family="${escHtml(item.id)}">Tell the family</button>
        <button type="button" class="sd-btn-plain sd-wide" data-sd-hw-celebrate-close="1">Done</button>
      </div>`;
    root.FamSchoolDayNav?.openDialog?.(`Nice work, ${kidFirst}!`, bodyHtml, (dlg) => {
      dlg.querySelector("[data-sd-hw-tell-family]")?.addEventListener("click", async () => {
        root.FamSchoolDayNav?.closeDialog?.();
        await shareInChat(item.id, "I finished this!");
      });
      dlg.querySelector("[data-sd-hw-celebrate-close]")?.addEventListener("click", () => {
        root.FamSchoolDayNav?.closeDialog?.();
      });
    });
  }

  async function toggleDone(id) {
    if (!isKid()) return;
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const item = items.find((h) => h && h.id === id);
    if (!item || pendingIds.has(id)) return;

    const prevStatus = item.status;
    const nextStatus = prevStatus === "done" ? "todo" : "done";
    inlineError = null;
    pendingIds.add(id);

    // Optimistic update
    item.status = nextStatus;
    render();
    refreshDialogIfOpen(id);

    try {
      const res = await root.auth.updateHomework(id, { status: nextStatus });
      const updated = (res && res.homework) || Object.assign({}, item, { status: nextStatus });
      syncItemInStore(updated);
      if (nextStatus === "done" && prevStatus !== "done") {
        celebrateOnce(updated);
      } else {
        root.toast?.("Homework reopened");
      }
    } catch (err) {
      // Revert optimistically with inline retry
      item.status = prevStatus;
      inlineError = {
        homeworkId: id,
        message: err.message || "Couldn't save homework status.",
        retryFn: () => toggleDone(id),
      };
      root.toast?.(inlineError.message);
    } finally {
      pendingIds.delete(id);
      render();
      refreshDialogIfOpen(id);
    }
  }

  async function toggleStep(id, index, done) {
    if (!isKid()) return;
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const item = items.find((h) => h && h.id === id);
    if (!item || !Array.isArray(item.checklist) || !item.checklist[index]) return;

    const prevDone = !!item.checklist[index].done;
    inlineError = null;
    item.checklist[index] = Object.assign({}, item.checklist[index], { done: !!done });
    render();
    refreshDialogIfOpen(id);

    try {
      const res = await apiJson(`/api/homework/${encodeURIComponent(id)}/checklist/${encodeURIComponent(index)}`, {
        method: "PATCH",
        body: JSON.stringify({ done: !!done }),
      });
      if (res && res.homework) syncItemInStore(res.homework);
    } catch (err) {
      item.checklist[index] = Object.assign({}, item.checklist[index], { done: prevDone });
      inlineError = {
        homeworkId: id,
        message: err.message || "Couldn't save that step.",
        retryFn: () => toggleStep(id, index, done),
      };
      root.toast?.(inlineError.message);
    } finally {
      render();
      refreshDialogIfOpen(id);
    }
  }

  async function scheduleStudy(id) {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const item = items.find((h) => h && h.id === id);
    if (!item) return;

    const todayIso = todayIsoDate();
    let suggestedDate = item.dueDate && item.dueDate > todayIso ? addDaysIso(item.dueDate, -1) : todayIso;
    if (suggestedDate < todayIso) suggestedDate = todayIso;
    let durationMin = Number(item.effortMin) > 0 ? Number(item.effortMin) : 30;

    try {
      const data = await apiJson(`/api/homework/${encodeURIComponent(id)}/work-session-suggestion?today=${encodeURIComponent(todayIso)}`, {
        method: "GET",
      });
      if (data && data.suggestion) {
        if (data.suggestion.date) suggestedDate = data.suggestion.date;
        if (data.suggestion.durationMin) durationMin = data.suggestion.durationMin;
      }
    } catch (e) { /* keep local fallback suggestion */ }

    const startTime = "16:30";
    const title = `Study · ${item.title}`;
    const notes = `Homework: ${item.title}${item.dueDate ? ` (due ${item.dueDate})` : ""} · ~${durationMin} min`;

    root.FamSchoolDayNav?.closeDialog?.();

    if (typeof root.FamCalendar?.openCreateFromChat === "function") {
      root.FamCalendar.openCreateFromChat({
        title,
        date: suggestedDate,
        time: startTime,
        durationMin,
        kidId: item.kidId || null,
        notes,
      });
      return;
    }

    if (typeof root.openAddEventModal === "function") {
      root.openAddEventModal(suggestedDate, startTime);
      const titleEl = document.getElementById("event-title");
      if (titleEl) titleEl.value = title;
      const notesEl = document.getElementById("event-notes");
      if (notesEl) notesEl.value = notes;
    }
  }

  async function shareInChat(id, customText) {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const item = items.find((h) => h && h.id === id);
    if (!item) return;
    const owner = kidName(item.kidId);
    const defaultText = item.status === "done"
      ? (isKid() ? "I finished this!" : `Nice work${owner ? ", " + owner : ""}!`)
      : (isKid() ? "Can someone help me with this?" : `${owner ? owner + ", w" : "W"}ant to plan time for this?`);
    const text = customText || defaultText;

    try {
      await apiJson("/api/chat/messages", {
        method: "POST",
        body: JSON.stringify({
          text,
          card: { type: "homework", id: item.id, title: item.title },
        }),
      });
      root.toast?.("Shared in family chat.");
      root.FamChat?.refresh?.();
      if (typeof root.pollChatMessages === "function") root.pollChatMessages();
      if (root.matchMedia?.("(max-width: 900px)")?.matches) {
        root.FamSchoolDayNav?.closeDialog?.();
        root.FamSchoolDayNav?.switchTab?.("chat");
      }
    } catch (err) {
      root.toast?.(err.message || "Could not share in chat.");
    }
  }

  function detailMarkup(item) {
    const todayIso = todayIsoDate();
    const tomorrowIso = addDaysIso(todayIso, 1);
    const due = dueInfo(item, todayIso, tomorrowIso);
    const kid = isKid();
    const child = kidName(item.kidId);
    const steps = Array.isArray(item.checklist) ? item.checklist : [];
    const doneSteps = steps.filter((s) => s && s.done).length;
    const instructions = [item.schoolDescription, item.notes && item.notes !== item.schoolDescription ? item.notes : ""]
      .filter(Boolean);
    const canManage = !kid || item.kidId === root.sessionUser?.kidId;
    const hasInlineErr = inlineError && inlineError.homeworkId === item.id;

    return `
      <div class="sd-hw-detail-head">
        <div>
          <span class="sd-pill">${escHtml(item.subject || "Homework")} · ${escHtml(sourceLabel(item.source))}</span>
        </div>
        <span class="sd-due ${due.cls}" aria-label="${escHtml(due.full)}">${escHtml(due.short)}</span>
      </div>
      <h2>${escHtml(item.title)}</h2>
      <div class="sd-hw-meta-grid">
        ${child ? `<span class="sd-pill"><span class="sd-kid-dot" style="--kid-color:${escHtml(kidColor(item.kidId))}"></span>${escHtml(child)}</span>` : ""}
        <span class="sd-pill">${escHtml(due.full)}${item.dueTime ? ` · ${escHtml(formatTime12(item.dueTime))}` : ""}</span>
        ${item.effortMin ? `<span class="sd-pill">~${escHtml(item.effortMin)} min</span>` : ""}
      </div>

      ${hasInlineErr ? `<div class="sd-error-box" role="alert" style="margin-bottom:14px">
        <span>${escHtml(inlineError.message)}</span>
        <button type="button" class="sd-btn-outline" data-sd-hw-retry="1">Retry</button>
      </div>` : ""}

      ${instructions.length ? `<div class="sd-hw-instructions">
        <h3>School instructions</h3>
        ${instructions.map((text) => `<p>${escHtml(text)}</p>`).join("")}
        ${item.schoolLink && isSafeHttps(item.schoolLink)
          ? `<p style="margin-top:10px"><a class="sd-link" href="${escHtml(item.schoolLink)}" target="_blank" rel="noopener noreferrer">Open school assignment ↗</a></p>`
          : ""}
      </div>` : (item.schoolLink && isSafeHttps(item.schoolLink)
        ? `<div class="sd-hw-instructions"><h3>School link</h3><p><a class="sd-link" href="${escHtml(item.schoolLink)}" target="_blank" rel="noopener noreferrer">Open school assignment ↗</a></p></div>`
        : "")}

      ${steps.length ? `<div class="sd-hw-steps">
        <h3>Steps · ${doneSteps} of ${steps.length} done</h3>
        <div class="sd-hw-step-list">
          ${steps.map((s, idx) => `
            <label class="sd-hw-step ${s.done ? "is-done" : ""}">
              <input type="checkbox" ${s.done ? "checked" : ""} ${kid ? `data-sd-hw-step="${escHtml(item.id)}" data-sd-hw-step-idx="${idx}"` : "disabled"}>
              <span>${escHtml(s.text)}</span>
            </label>`).join("")}
        </div>
        ${!kid ? `<p class="sd-hw-role-note">Students check off their own steps and completion.</p>` : ""}
      </div>` : (!kid ? `<p class="sd-hw-role-note" style="margin-bottom:16px">Students mark their own homework complete.</p>` : "")}

      <div class="sd-hw-actions">
        ${kid ? `<button type="button" class="${item.status === "done" ? "sd-btn-outline" : "sd-btn-fill"} sd-wide" data-sd-hw-toggle-done="${escHtml(item.id)}" ${pendingIds.has(item.id) ? "disabled" : ""}>${item.status === "done" ? "Reopen assignment" : "Mark as done"}</button>` : ""}
        <div class="sd-hw-actions-row">
          <button type="button" class="sd-btn-soft" data-sd-hw-study="${escHtml(item.id)}">Schedule study time</button>
          <button type="button" class="sd-btn-soft" data-sd-hw-share="${escHtml(item.id)}">Share in family chat</button>
        </div>
        ${canManage ? `<div class="sd-hw-actions-row">
          <button type="button" class="sd-btn-outline" data-sd-hw-edit="${escHtml(item.id)}">Edit</button>
          <button type="button" class="sd-btn-plain" style="color:var(--sd-danger)" data-sd-hw-delete="${escHtml(item.id)}">Delete</button>
        </div>` : ""}
      </div>
    `;
  }

  function bindDetailHandlers(container, item) {
    if (!container || !item) return;
    container.querySelector("[data-sd-hw-retry]")?.addEventListener("click", () => {
      inlineError?.retryFn?.();
    });
    container.querySelectorAll("[data-sd-hw-step]").forEach((cb) => {
      cb.addEventListener("change", () => {
        toggleStep(cb.dataset.sdHwStep, Number(cb.dataset.sdHwStepIdx), cb.checked);
      });
    });
    container.querySelector("[data-sd-hw-toggle-done]")?.addEventListener("click", () => {
      toggleDone(item.id);
    });
    container.querySelector("[data-sd-hw-study]")?.addEventListener("click", () => {
      scheduleStudy(item.id);
    });
    container.querySelector("[data-sd-hw-share]")?.addEventListener("click", () => {
      shareInChat(item.id);
    });
    container.querySelector("[data-sd-hw-edit]")?.addEventListener("click", () => {
      root.FamSchoolDayNav?.closeDialog?.();
      if (typeof root.activeHomeworkId !== "undefined") root.activeHomeworkId = item.id;
      if (typeof root.editCurrentHomework === "function") {
        // Set activeHomeworkId inside app.js by calling openHomeworkDetail? Better: use a small helper if exposed
        if (typeof root.famEditHomeworkById === "function") root.famEditHomeworkById(item.id);
        else {
          root.openHomeworkDetail?.(item.id);
          root.editCurrentHomework?.();
        }
      }
    });
    container.querySelector("[data-sd-hw-delete]")?.addEventListener("click", async () => {
      if (!confirm(`Delete "${item.title}"?`)) return;
      try {
        await root.auth.deleteHomework(item.id);
        if (Array.isArray(root.homeworkItems)) {
          const idx = root.homeworkItems.findIndex((h) => h && h.id === item.id);
          if (idx >= 0) root.homeworkItems.splice(idx, 1);
        }
        if (selectedId === item.id) selectedId = null;
        root.FamSchoolDayNav?.closeDialog?.();
        root.toast?.("Homework removed.");
        render();
        root.FamSchoolDayToday?.render?.();
        root.FamSchoolDayNav?.refreshHomeworkBadge?.();
        root.FamCalendar?.render?.();
      } catch (err) {
        root.toast?.(err.message || "Could not delete homework.");
      }
    });
  }

  function refreshDialogIfOpen(id) {
    const dlg = document.getElementById("sd-dialog");
    if (!dlg || !dlg.open || dlg.dataset.hwDetailId !== id) return;
    const item = (root.homeworkItems || []).find((h) => h && h.id === id);
    if (!item) return;
    const body = dlg.querySelector(".sd-dlg-body");
    if (body) {
      body.innerHTML = detailMarkup(item);
      bindDetailHandlers(body, item);
    }
  }

  function openDetail(id) {
    const items = Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const item = items.find((h) => h && h.id === id);
    if (!item) return;

    const visible = filteredItems();
    const isInFiltered = visible.some((x) => x.id === id);
    if (isInFiltered) {
      selectedId = id;
      render();
    }

    const isNarrow = root.matchMedia?.("(max-width: 900px)")?.matches;
    if (isNarrow || !isInFiltered) {
      const dlg = document.getElementById("sd-dialog");
      if (dlg) dlg.dataset.hwDetailId = id;
      root.FamSchoolDayNav?.openDialog?.(item.subject || "Homework", detailMarkup(item), (dialogEl) => {
        bindDetailHandlers(dialogEl, item);
      });
    }
  }

  function renderRow(item, todayIso, tomorrowIso) {
    const kid = isKid();
    const done = item.status === "done";
    const overdue = !done && item.dueDate && item.dueDate < todayIso;
    const due = dueInfo(item, todayIso, tomorrowIso);
    const child = kidName(item.kidId);
    const color = kidColor(item.kidId);
    const subject = item.subject || "Homework";
    const src = sourceLabel(item.source);
    const isSelected = item.id === selectedId;
    const aria = `${item.title}${!kid && child ? `, ${child}` : ""}, ${subject}, ${due.full}`;

    const checkMarkup = kid
      ? `<button type="button" class="sd-hw-check" data-sd-hw-row-toggle="${escHtml(item.id)}" aria-label="${done ? `Mark ${item.title} not done` : `Mark ${item.title} done`}" aria-pressed="${done}" ${pendingIds.has(item.id) ? "disabled" : ""}>
          <span class="sd-hw-check-box ${done ? "is-done" : ""} ${overdue ? "is-overdue" : ""}">
            ${done ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>' : ""}
          </span>
        </button>`
      : `<span class="sd-hw-status-dot ${done ? "is-done" : ""}" aria-label="${done ? "Completed" : "To do"}">
          ${done ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>' : ""}
        </span>`;

    return `
      <div class="sd-hw-row-wrap ${isSelected ? "is-selected" : ""}" data-sd-hw-row="${escHtml(item.id)}">
        ${checkMarkup}
        <button type="button" class="sd-assignment" data-sd-hw-select="${escHtml(item.id)}" aria-label="${escHtml(aria)}" aria-pressed="${isSelected}">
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
        </button>
      </div>`;
  }

  function render() {
    const container = document.getElementById("sd-homework-root");
    if (!container || !root.sessionUser) return;

    const kid = isKid();
    const todayIso = todayIsoDate();
    const tomorrowIso = addDaysIso(todayIso, 1);
    const loadState = root.homeworkLoadState || "idle";
    const visible = filteredItems();

    if (!visible.some((item) => item.id === selectedId)) {
      selectedId = visible[0] ? visible[0].id : null;
    }

    const kids = (root.currentFamily?.kids || []).filter((k) => !kid || k.id === root.sessionUser?.kidId);
    const subjects = allSubjects();
    if (selectedSubject && !subjects.includes(selectedSubject)) selectedSubject = "";

    const kidPillsHtml = !kid && kids.length > 0
      ? `<button type="button" class="sd-filter-pill ${selectedKidId === null ? "selected" : ""}" data-sd-hw-kid="" aria-pressed="${selectedKidId === null}">Everyone</button>` +
        kids.map((k) => `<button type="button" class="sd-filter-pill ${selectedKidId === k.id ? "selected" : ""}" data-sd-hw-kid="${escHtml(k.id)}" aria-pressed="${selectedKidId === k.id}"><span class="sd-kid-dot" style="--kid-color:${escHtml(kidColor(k.id))}" aria-hidden="true"></span>${escHtml(k.name)}</button>`).join("")
      : "";

    const subjectSelectHtml = subjects.length > 0
      ? `<select class="sd-filter-select" id="sd-hw-subject-select" aria-label="Filter by subject">
          <option value="">All subjects</option>
          ${subjects.map((s) => `<option value="${escHtml(s)}" ${selectedSubject === s ? "selected" : ""}>${escHtml(s)}</option>`).join("")}
        </select>`
      : "";

    const completedToggleHtml = `<button type="button" class="sd-filter-pill ${showCompleted ? "selected" : ""}" id="sd-hw-done-toggle" aria-pressed="${showCompleted}">Completed</button>`;

    const groups = groupItems(visible, todayIso, tomorrowIso);
    let timelineHtml = "";
    if (loadState === "error" && !visible.length) {
      timelineHtml = `<div class="sd-error-box" role="alert">
        <span>Couldn't load homework.</span>
        <button type="button" class="sd-btn-outline" id="sd-hw-reload">Try again</button>
      </div>`;
    } else if (loadState === "loading" && !visible.length) {
      timelineHtml = `<div class="sd-empty">Loading homework…</div>`;
    } else if (!groups.length) {
      timelineHtml = `<div class="sd-empty">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>
        <span>${showCompleted ? "No completed assignments yet." : "No open homework."}</span>
      </div>`;
    } else {
      timelineHtml = `<div class="sd-hw-groups">${groups.map((g) => `
        <section aria-label="${escHtml(g.title)} homework">
          <div class="sd-hw-group-head ${g.overdue ? "is-overdue" : ""}">
            <h2>${escHtml(g.title)}</h2>
            <span class="sd-pill">${g.items.length}</span>
          </div>
          <div class="sd-list">${g.items.map((item) => renderRow(item, todayIso, tomorrowIso)).join("")}</div>
        </section>`).join("")}</div>`;
    }

    const activeItem = visible.find((item) => item.id === selectedId) || null;
    const errorBanner = loadState === "error" && visible.length
      ? `<div class="sd-error-box" role="alert" style="margin-bottom:14px"><span>Couldn't refresh homework. Showing last loaded items.</span><button type="button" class="sd-btn-outline" id="sd-hw-reload">Retry</button></div>`
      : "";

    container.innerHTML = `
      <header class="sd-hw-top">
        <h1>Homework</h1>
        <div class="sd-hw-top-actions">
          <button type="button" class="sd-btn-soft" id="sd-hw-scan-btn">Scan diary</button>
          <button type="button" class="sd-btn-fill" id="sd-hw-add-btn">+ Add</button>
        </div>
      </header>

      <div class="sd-filters" role="group" aria-label="Homework filters">
        ${kidPillsHtml}
        ${subjectSelectHtml}
        ${completedToggleHtml}
      </div>

      ${errorBanner}

      <div class="sd-hw-layout ${activeItem ? "" : "is-single"}">
        <div>${timelineHtml}</div>
        ${activeItem ? `<aside class="sd-hw-detail" id="sd-hw-detail" aria-label="Assignment details">${detailMarkup(activeItem)}</aside>` : ""}
      </div>
    `;

    container.querySelector("#sd-hw-add-btn")?.addEventListener("click", () => root.openAddHomeworkModal?.());
    container.querySelector("#sd-hw-scan-btn")?.addEventListener("click", () => root.openSnapHomeworkModal?.());
    container.querySelector("#sd-hw-reload")?.addEventListener("click", () => {
      root.loadHomework?.().then(() => {
        render();
        root.FamSchoolDayNav?.refreshHomeworkBadge?.();
      });
    });

    container.querySelectorAll("[data-sd-hw-kid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedKidId = btn.dataset.sdHwKid || null;
        render();
      });
    });

    container.querySelector("#sd-hw-subject-select")?.addEventListener("change", (e) => {
      selectedSubject = e.target.value || "";
      render();
    });

    container.querySelector("#sd-hw-done-toggle")?.addEventListener("click", () => {
      showCompleted = !showCompleted;
      render();
    });

    container.querySelectorAll("[data-sd-hw-select]").forEach((btn) => {
      btn.addEventListener("click", () => openDetail(btn.dataset.sdHwSelect));
    });

    container.querySelectorAll("[data-sd-hw-row-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleDone(btn.dataset.sdHwRowToggle);
      });
    });

    const detailEl = container.querySelector("#sd-hw-detail");
    if (detailEl && activeItem) bindDetailHandlers(detailEl, activeItem);
  }

  function clear() {
    selectedKidId = null;
    selectedSubject = "";
    showCompleted = false;
    selectedId = null;
    inlineError = null;
    pendingIds.clear();
    celebratingId = null;
  }

  root.FamSchoolDayHomework = {
    render,
    clear,
    openDetail,
    toggleDone,
    toggleStep,
    scheduleStudy,
    shareInChat,
    setFilterKid: (kidId) => {
      selectedKidId = kidId || null;
      render();
    },
    setFilterStatus: (done) => {
      showCompleted = !!done;
      render();
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
