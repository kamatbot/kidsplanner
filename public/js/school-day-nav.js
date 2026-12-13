/* ==========================================================================
   School Day Navigation & Shell Controller (window.FamSchoolDayNav)
   ========================================================================== */
(function (root) {
  "use strict";

  const PRIMARY_TABS = ["today", "calendar", "homework", "personal", "chat"];
  const UTILITY_TABS = new Set(["goals", "activities", "notes", "settings", "school", "hermes", "child"]);
  const ALL_TABS = new Set([...PRIMARY_TABS, ...UTILITY_TABS]);

  let currentTab = "today";
  let priorTab = "today";
  let initialized = false;
  let lastTriggerEl = null;
  const scrollPositions = new Map();

  function escHtml(value) {
    if (typeof root.esc === "function") return root.esc(value);
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function isKid() {
    return typeof root.isKidSession === "function" ? root.isKidSession() : false;
  }

  function normalizeTab(raw) {
    const t = String(raw || "").trim().toLowerCase();
    if (t === "home") return "today";
    if (ALL_TABS.has(t)) return t;
    return "today";
  }

  function getShell() {
    return document.getElementById("sd-app-shell") || document.querySelector(".app-shell");
  }

  function getPlanner() {
    return document.getElementById("planner");
  }

  function getDialog() {
    return document.getElementById("sd-dialog");
  }

  function applyShellLayout(tab) {
    const shell = getShell();
    if (!shell) return;
    shell.classList.toggle("isCalendar", tab === "calendar");
    shell.classList.toggle("is-chat-full", tab === "chat");
    shell.classList.toggle("is-utility-tab", UTILITY_TABS.has(tab));
    ensureChatCollapseButton(tab === "chat");
  }

  function ensureChatCollapseButton(show) {
    const header = document.querySelector("#chat-dock .chat-dock-header");
    if (!header) return;
    let btn = document.getElementById("sd-chat-collapse-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "sd-chat-collapse-btn";
      btn.className = "sd-tool sd-chat-collapse-btn";
      btn.setAttribute("aria-label", "Back to planner");
      btn.setAttribute("title", "Back to planner");
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6m-6 0 6-6M20 10h-6V4m6 0-6 6"/></svg>';
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        exitChat();
      });
      header.appendChild(btn);
    }
    btn.hidden = !show;
  }

  function refreshAccountBar() {
    const addBtn = document.getElementById("sd-add-btn");
    const addLabel = document.getElementById("sd-add-label");
    if (!addBtn) return;

    if (currentTab === "calendar") {
      const calState = root.FamCalendar?.getState?.();
      if (calState && calState.timetableOnly) {
        addBtn.hidden = true;
        return;
      }
      addBtn.hidden = false;
      if (addLabel) addLabel.textContent = "Add event";
      addBtn.setAttribute("aria-label", "Add event");
      return;
    }

    addBtn.hidden = false;
    if (addLabel) addLabel.textContent = "Add";
    addBtn.setAttribute("aria-label", "Add");
  }

  function refreshNavAndAccount() {
    const schoolLabel = document.getElementById("sd-nav-school-label");
    if (schoolLabel) schoolLabel.textContent = isKid() ? "My school" : "School";

    const user = typeof root.sessionUser !== "undefined" ? root.sessionUser : null;
    const displayName = (typeof root.ownName === "function" && root.ownName()) || (user && user.name) || "Account";
    const profileName = document.getElementById("sd-profile-name");
    if (profileName) profileName.textContent = displayName;

    const avatarEl = document.getElementById("sd-profile-avatar");
    if (avatarEl) {
      if (isKid() && user?.kidId && typeof root.kidAvatarMarkup === "function") {
        avatarEl.innerHTML = root.kidAvatarMarkup(user.kidId);
        avatarEl.style.background = (typeof root.kidColorFor === "function" && root.kidColorFor(user.kidId)) || "var(--sd-wash)";
      } else {
        avatarEl.textContent = displayName.trim().slice(0, 1).toUpperCase() || "F";
        avatarEl.style.background = "var(--sd-wash)";
        avatarEl.style.color = "var(--sd-action)";
      }
    }

    refreshHomeworkBadge();
    refreshAccountBar();
  }

  function refreshHomeworkBadge() {
    const badge = document.getElementById("sd-homework-badge");
    if (!badge) return;
    const items = typeof root.homeworkItems !== "undefined" && Array.isArray(root.homeworkItems) ? root.homeworkItems : [];
    const todayIso = typeof root.isoDate === "function" ? root.isoDate(new Date()) : new Date().toISOString().slice(0, 10);
    const openUrgent = items.filter((h) => h && h.status !== "done" && h.dueDate && h.dueDate <= todayIso).length;
    badge.textContent = String(openUrgent);
    badge.hidden = openUrgent === 0;
  }

  function switchTab(rawTab, opts = {}) {
    let tab = normalizeTab(rawTab);
    const user = typeof root.sessionUser !== "undefined" ? root.sessionUser : null;
    const fam = typeof root.currentFamily !== "undefined" ? root.currentFamily : null;
    const activeChildId = typeof root.activeChildViewId !== "undefined" ? root.activeChildViewId : null;
    if (tab === "child" && (isKid() || !user || !fam?.kids?.some((k) => k.id === activeChildId))) {
      tab = "today";
    }

    const planner = getPlanner();
    if (planner && currentTab !== "chat") {
      scrollPositions.set(currentTab, planner.scrollTop);
    }

    if (tab === "chat") {
      if (currentTab !== "chat") priorTab = currentTab;
    } else if (PRIMARY_TABS.includes(tab)) {
      priorTab = tab;
    }

    currentTab = tab;

    document.querySelectorAll(".sd-nav-btn[data-sd-tab]").forEach((btn) => {
      const active = btn.dataset.sdTab === tab;
      btn.classList.toggle("active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    const childPanel = document.getElementById("tab-child");
    if (childPanel) childPanel.hidden = tab !== "child";

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${tab}`);
    });

    applyShellLayout(tab);
    refreshAccountBar();

    if (planner && tab !== "chat") {
      const savedTop = scrollPositions.get(tab) || 0;
      requestAnimationFrame(() => {
        planner.scrollTop = savedTop;
      });
    }

    if (!opts.skipActivated) {
      if (typeof root.famOnTabActivated === "function") {
        root.famOnTabActivated(tab);
      }
      if (tab === "today") root.FamSchoolDayToday?.render?.();
      if (tab === "calendar") root.FamCalendar?.render?.();
      if (tab === "homework") root.FamSchoolDayHomework?.render?.();
      if (tab === "school") root.FamSchool?.render?.();
    }
    root.FamChat?.onTabChange?.(tab);
    return tab;
  }

  function exitChat() {
    if (currentTab !== "chat") return;
    switchTab(priorTab && priorTab !== "chat" ? priorTab : "today");
  }

  function getCurrentTab() {
    return currentTab;
  }

  function closeDialog() {
    const dlg = getDialog();
    if (!dlg) return;
    if (dlg.open) dlg.close();
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function" && lastTriggerEl.isConnected) {
      lastTriggerEl.focus({ preventScroll: true });
    }
    lastTriggerEl = null;
  }

  function openDialog(title, bodyHtml, onBind) {
    const dlg = getDialog();
    if (!dlg) return;
    lastTriggerEl = document.activeElement;
    dlg.innerHTML = `
      <div class="sd-dlg-top">
        <h2 id="sd-dialog-title">${escHtml(title)}</h2>
        <button type="button" class="sd-tool" data-sd-close="1" aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
        </button>
      </div>
      <div class="sd-dlg-body">${bodyHtml}</div>
    `;
    dlg.querySelector('[data-sd-close="1"]')?.addEventListener("click", closeDialog);
    if (typeof onBind === "function") onBind(dlg);
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }

  function rowMarkup(attrs, iconSvg, title, subtitle) {
    return `<button type="button" class="sd-row" ${attrs}>
      <span class="sd-row-main">
        ${iconSvg}
        <span class="sd-row-text">
          <strong>${escHtml(title)}</strong>
          ${subtitle ? `<small>${escHtml(subtitle)}</small>` : ""}
        </span>
      </span>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
    </button>`;
  }

  function linkRowMarkup(href, iconSvg, title, subtitle) {
    return `<a class="sd-row" href="${escHtml(href)}">
      <span class="sd-row-main">
        ${iconSvg}
        <span class="sd-row-text">
          <strong>${escHtml(title)}</strong>
          ${subtitle ? `<small>${escHtml(subtitle)}</small>` : ""}
        </span>
      </span>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
    </a>`;
  }

  function iconSvg(pathD) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${pathD}"/></svg>`;
  }

  function openAddMenu() {
    if (currentTab === "calendar") {
      const calState = root.FamCalendar?.getState?.();
      if (calState && calState.timetableOnly) return;
      if (typeof root.FamCalendar?.openCreateFromChat === "function") {
        root.FamCalendar.openCreateFromChat({});
      } else if (typeof root.openAddEventModal === "function") {
        root.openAddEventModal();
      }
      return;
    }

    const kid = isKid();
    const rows = [
      rowMarkup('data-sd-add-action="homework"', iconSvg("M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15"), "Homework", "Add an assignment"),
      rowMarkup('data-sd-add-action="event"', iconSvg("M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M8 3v4m8-4v4M3 10h18"), "Calendar event", "Practice, pickup, or study time"),
    ];
    if (!kid) {
      rows.push(rowMarkup('data-sd-add-action="school"', iconSvg("M2 9 12 4l10 5-10 5-10-5ZM6 11v6q6 5 12 0v-6m4-2v7"), "School connection", "Sync homework and timetable"));
    }

    openDialog("Add to your plan", `<div class="sd-dlg-list">${rows.join("")}</div>`, (dlg) => {
      dlg.querySelectorAll("[data-sd-add-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.dataset.sdAddAction;
          closeDialog();
          if (action === "homework") {
            root.openAddHomeworkModal?.();
          } else if (action === "event") {
            if (typeof root.FamCalendar?.openCreateFromChat === "function") root.FamCalendar.openCreateFromChat({});
            else root.openAddEventModal?.();
          } else if (action === "school") {
            switchTab("school");
          }
        });
      });
    });
  }

  function currentThemeChoice() {
    try {
      const raw = localStorage.getItem("fam_theme");
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed === "light" || parsed === "dark" ? parsed : "system";
    } catch (e) {
      return "system";
    }
  }

  function refreshAppearanceToggle() {
    const dlg = getDialog();
    if (!dlg || !dlg.open) return;
    const choice = currentThemeChoice();
    dlg.querySelectorAll("[data-sd-theme]").forEach((btn) => {
      const active = btn.dataset.sdTheme === choice;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function openFamilyTools() {
    const kid = isKid();
    const user = typeof root.sessionUser !== "undefined" ? root.sessionUser : null;
    const fam = typeof root.currentFamily !== "undefined" ? root.currentFamily : null;
    const displayName = (typeof root.ownName === "function" && root.ownName()) || (user && user.name) || "Account";
    const roleLabel = kid ? "Student" : "Parent";
    const famLabel = fam && fam.name ? ` · ${fam.name}` : "";
    const theme = currentThemeChoice();

    const toolsRows = [
      linkRowMarkup("/trips", iconSvg("M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"), "Trips", "Shared travel planning"),
    ];
    if (!kid) {
      toolsRows.push(linkRowMarkup("/meals", iconSvg("M4 13h16a1 1 0 0 1 1 1 7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7 1 1 0 0 1 1-1Z"), "Meals", "Menu, pantry, and shopping"));
    }
    toolsRows.push(
      rowMarkup('data-sd-tool-tab="notes"', iconSvg("M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"), "Notes", "Saved quotes, reflections, and pins"),
      rowMarkup('data-sd-tool-tab="activities"', iconSvg("M3 12h4l3-8 4 16 3-8h4"), "Activities", "Clubs, gear, and schedules"),
      rowMarkup('data-sd-tool-tab="goals"', iconSvg("M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Zm0 5a4 4 0 1 0 4 4"), "Goals", "Habits and milestones"),
      rowMarkup('data-sd-tool-tab="school"', iconSvg("M2 9 12 4l10 5-10 5-10-5ZM6 11v6q6 5 12 0v-6m4-2v7"), "School connection", "Feeds, sync status, and calendars"),
      rowMarkup('data-sd-tool-tab="hermes"', iconSvg("M5 18C-2 10 5 3 12 3c6 0 10 4 10 9s-5 9-12 8l-6 2z"), "Cuety", "Private assistant thread")
    );

    const settingsRows = [
      rowMarkup('data-sd-settings-sec="family"', iconSvg("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87"), "Family members", kid ? "View family settings" : "Parents, kids, and invite code"),
      rowMarkup('data-sd-settings-sec="connections"', iconSvg("M9 15l6-6m-2-3 2-2a4 4 0 0 1 6 6l-3 3m-7 5-2 2a4 4 0 1 1-6-6l3-3"), "Connections & Watches", "Apple Watches and assistant gateway"),
    ];
    if (!kid) {
      settingsRows.push(
        linkRowMarkup("/billing", iconSvg("M3 6h18v12H3zM3 10h18"), "Billing", "Plan and subscription"),
        linkRowMarkup("/security", iconSvg("M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3"), "Security & passkeys", "Passkeys and recovery backup codes")
      );
    }

    const bodyHtml = `
      <div class="sd-account-summary">
        <span class="sd-profile-avatar">${escHtml(displayName.trim().slice(0, 1).toUpperCase() || "F")}</span>
        <div>
          <strong>${escHtml(displayName)}</strong>
          <div style="font-size:13px;color:var(--sd-muted)">${escHtml(roleLabel + famLabel)}</div>
        </div>
      </div>

      <div>
        <div class="sd-dlg-group-title">Family tools</div>
        <div class="sd-dlg-list">${toolsRows.join("")}</div>
      </div>

      <div>
        <div class="sd-dlg-group-title">Settings</div>
        <div class="sd-appearance-row" style="margin-bottom:10px">
          <span style="font-size:15px;font-weight:600">Appearance</span>
          <div class="sd-seg" role="group" aria-label="Appearance">
            <button type="button" data-sd-theme="system" class="${theme === "system" ? "active" : ""}" aria-pressed="${theme === "system"}">Auto</button>
            <button type="button" data-sd-theme="light" class="${theme === "light" ? "active" : ""}" aria-pressed="${theme === "light"}">Light</button>
            <button type="button" data-sd-theme="dark" class="${theme === "dark" ? "active" : ""}" aria-pressed="${theme === "dark"}">Dark</button>
          </div>
        </div>
        <div class="sd-dlg-list">${settingsRows.join("")}</div>
      </div>

      <button type="button" class="sd-btn-outline sd-wide" id="sd-dialog-signout" style="color:var(--sd-danger)">Sign out</button>
    `;

    openDialog("Family tools & Account", bodyHtml, (dlg) => {
      dlg.querySelectorAll("[data-sd-tool-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.sdToolTab;
          closeDialog();
          switchTab(target);
        });
      });
      dlg.querySelectorAll("[data-sd-settings-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sec = btn.dataset.sdSettingsSec;
          closeDialog();
          if (typeof root.showSettingsSection === "function") root.showSettingsSection(sec);
          switchTab("settings");
        });
      });
      dlg.querySelectorAll("[data-sd-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (typeof root.setTheme === "function") root.setTheme(btn.dataset.sdTheme);
          refreshAppearanceToggle();
        });
      });
      dlg.querySelector("#sd-dialog-signout")?.addEventListener("click", () => {
        closeDialog();
        root.handleLogout?.();
      });
    });
  }

  function resolveDeepLinkTab() {
    if (root.location && root.location.hash === "#calendar") return "calendar";
    const params = new URLSearchParams((root.location && root.location.search) || "");
    if (params.get("chat") === "hermes") return "hermes";
    const requested = params.get("tab");
    if (requested && ALL_TABS.has(normalizeTab(requested))) return normalizeTab(requested);
    return null;
  }

  function init() {
    if (!initialized) {
      initialized = true;

      document.getElementById("sd-logo-btn")?.addEventListener("click", () => switchTab("today"));
      document.querySelectorAll(".sd-nav-btn[data-sd-tab]").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.sdTab));
      });
      document.querySelectorAll("[data-sd-tab-jump]").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.sdTabJump));
      });
      document.getElementById("sd-add-btn")?.addEventListener("click", openAddMenu);
      document.getElementById("sd-profile-btn")?.addEventListener("click", openFamilyTools);

      const dlg = getDialog();
      dlg?.addEventListener("click", (e) => {
        if (e.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
          closeDialog();
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const dialogEl = getDialog();
          if (dialogEl && dialogEl.open) {
            closeDialog();
            return;
          }
          if (currentTab === "chat" && !document.querySelector(".modal-overlay.open")) {
            exitChat();
          }
        }
      });

      root.addEventListener("hashchange", () => {
        if (root.location.hash === "#calendar") switchTab("calendar");
      });
      root.addEventListener("fam:calendar-state", refreshAccountBar);
    }

    refreshNavAndAccount();
    applyShellLayout(currentTab);
  }

  root.FamSchoolDayNav = {
    init,
    switchTab,
    getCurrentTab,
    openFamilyTools,
    openAddMenu,
    refreshNavAndAccount,
    refreshAccountBar,
    refreshHomeworkBadge,
    refreshAppearanceToggle,
    applyShellLayout,
    exitChat,
    openDialog,
    closeDialog,
    resolveDeepLinkTab,
  };
})(typeof window !== "undefined" ? window : globalThis);
