/* ============================================================
   SCHOOL DAY — SCHOOL DESTINATION (public/js/school-day-school.js)
   Exposes window.FamSchool = { render, loadSummary, getSummary, openConnectModal }
   Renders into #tab-school for both Parent ("School") and Kid ("My school").
   Never stores capability URLs in localStorage, logs, or DOM values.
   ============================================================ */
(function (root) {
  'use strict';

  const STA_ORIGIN = 'https://bangkok.learn.nae.school';
  const STA_HOMEWORK_PATH = '/local/sta/api/childhomework.php';
  const STA_TIMETABLE_PATH = '/local/sta/api/childtimetable.php';

  let stylesInjected = false;
  let activeDialog = null;

  const state = {
    summary: null,
    summaryState: 'idle', // idle | loading | ready | error
    summaryError: '',
    status: null,
    statusState: 'idle',
    statusError: '',
    feeds: null,
    feedsState: 'idle',
    feedsError: '',
    syncErrors: [],
    syncingKids: new Set(),
    syncingAllFeeds: false,
    loadingPromise: null,
  };

  function esc(value) {
    if (typeof root.esc === 'function') return root.esc(value);
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isKid() {
    if (typeof root.isKidSession === 'function') return !!root.isKidSession();
    return !!(root.sessionUser && root.sessionUser.role === 'kid');
  }

  function getFamily() {
    return root.currentFamily || null;
  }

  function kidColor(kidId) {
    if (typeof root.kidColorFor === 'function') {
      const c = root.kidColorFor(kidId);
      if (c) return c;
    }
    const fam = getFamily();
    const k = fam && Array.isArray(fam.kids) ? fam.kids.find((x) => x.id === kidId) : null;
    return (k && k.color) || 'var(--sd-violet, #6943ed)';
  }

  function toast(msg) {
    if (typeof root.toast === 'function') root.toast(msg);
  }

  function timeAgo(iso) {
    if (!iso) return 'never';
    const ms = Date.now() - Date.parse(iso);
    if (!Number.isFinite(ms) || ms < 0) return 'just now';
    if (ms < 60000) return 'just now';
    if (ms < 3600000) return `${Math.round(ms / 60000)} min ago`;
    if (ms < 86400000) return `${Math.round(ms / 3600000)} hr ago`;
    const days = Math.round(ms / 86400000);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  function safeErrorText(value, fallback = 'Could not update the school feeds. Try again later.') {
    if (typeof root.schoolApiErrorText === 'function') {
      return root.schoolApiErrorText(value, fallback);
    }
    const raw = String(value && value.message ? value.message : value || '').toLowerCase();
    if (raw.includes('same child')) return 'The homework and timetable links must belong to the same child.';
    if (raw.includes('homework:')) return 'Check the homework link and paste the complete private URL.';
    if (raw.includes('timetable:')) return 'Check the timetable link and paste the complete private URL.';
    if (raw.includes('no longer valid')) return 'The private links are no longer valid. Replace them here or contact school IT.';
    if (raw.includes('format has changed')) return 'The school feed format has changed. Contact school IT before syncing again.';
    if (raw.includes('saved school link could not be read')) return 'The saved private links could not be read. Replace them here.';
    if (raw.includes('temporarily unavailable') || raw.includes('could not reach')) return 'The school feeds are temporarily unavailable. Try again later.';
    if (raw.includes('secure storage') || raw.includes('encryption')) return 'Secure storage is not configured, so private school links cannot be saved.';
    if (raw.includes('kid not found')) return 'That child is no longer available in this family.';
    return fallback;
  }

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
    }, opts));
    let body = null;
    try { body = await res.json(); } catch (_) { /* ignore non-JSON */ }
    if (!res.ok) {
      const err = new Error((body && body.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body;
  }

  function parseStaLinkClient(raw, expectedPath) {
    const text = String(raw || '').trim();
    if (!text) return { error: 'Paste the complete private school link.' };
    if (text.length > 2048) return { error: 'That link is too long. Paste only the private school link.' };
    let url;
    try {
      url = new URL(text);
    } catch (_) {
      return { error: 'Paste a valid https:// link from the St Andrews child feed page.' };
    }
    if (url.origin !== STA_ORIGIN) {
      return { error: 'Use a private link from bangkok.learn.nae.school.' };
    }
    if (url.pathname !== expectedPath) {
      return {
        error: expectedPath === STA_HOMEWORK_PATH
          ? 'This looks like the wrong link. Use the Homework (childhomework.php) link here.'
          : 'This looks like the wrong link. Use the Timetable (childtimetable.php) link here.',
      };
    }
    const code = url.searchParams.get('code') || '';
    if (code.length < 16 || !/^[A-Za-z0-9+/_=-]+$/.test(code)) {
      return { error: 'This link is missing its private access code.' };
    }
    return { code };
  }

  function validateFeedPair(homeworkUrl, timetableUrl) {
    const hw = parseStaLinkClient(homeworkUrl, STA_HOMEWORK_PATH);
    const tt = parseStaLinkClient(timetableUrl, STA_TIMETABLE_PATH);
    const out = {
      ok: !hw.error && !tt.error,
      homeworkHint: hw.error || '',
      timetableHint: tt.error || '',
      generalHint: '',
    };
    if (out.ok && hw.code !== tt.code) {
      out.ok = false;
      out.generalHint = 'The homework and timetable links belong to different children. Paste both links from the same child\'s profile.';
      out.homeworkHint = 'Access code does not match the timetable link.';
      out.timetableHint = 'Access code does not match the homework link.';
    }
    return out;
  }

  function mapServerErrorToFieldHints(message) {
    const raw = String(message || '');
    const lower = raw.toLowerCase();
    if (lower.includes('same child')) {
      return {
        homeworkHint: 'Check that this homework link belongs to the same child.',
        timetableHint: 'Check that this timetable link belongs to the same child.',
        generalHint: 'The homework and timetable links must belong to the same child.',
      };
    }
    if (lower.startsWith('homework:')) {
      return {
        homeworkHint: 'Check the homework link and paste the complete childhomework.php URL.',
        timetableHint: '',
        generalHint: '',
      };
    }
    if (lower.startsWith('timetable:')) {
      return {
        homeworkHint: '',
        timetableHint: 'Check the timetable link and paste the complete childtimetable.php URL.',
        generalHint: '',
      };
    }
    return {
      homeworkHint: '',
      timetableHint: '',
      generalHint: safeErrorText(raw, 'Could not connect these school links.'),
    };
  }

  function injectStyles() {
    if (stylesInjected || typeof document === 'undefined') return;
    if (document.getElementById('sd-school-styles')) { stylesInjected = true; return; }
    const style = document.createElement('style');
    style.id = 'sd-school-styles';
    style.textContent = `
      .sd-school-wrap { max-width: 820px; margin: 0 auto; padding-bottom: 48px; }
      .sd-school-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
      .sd-school-head h1 { margin: 0; font-size: clamp(28px, 2.5vw, 38px); font-weight: 720; letter-spacing: -0.045em; color: var(--sd-ink, #222237); }
      .sd-school-banner { display: flex; align-items: center; gap: 16px; padding: 20px 22px; border-radius: var(--sd-radius, 22px); background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); margin-bottom: 20px; }
      .sd-school-banner-icon { width: 44px; height: 44px; border-radius: 14px; background: var(--sd-card, #ffffff); color: var(--sd-violet, #6943ed); display: grid; place-items: center; flex: none; }
      .sd-school-banner h2 { margin: 0; font-size: 19px; font-weight: 700; letter-spacing: -0.03em; color: var(--sd-ink, #222237); }
      .sd-school-banner p { margin: 4px 0 0; font-size: 14px; color: var(--sd-muted, #66657a); }
      .sd-school-cards { display: grid; gap: 16px; margin-bottom: 28px; }
      .sd-school-card { background: var(--sd-card, #ffffff); border: 1px solid var(--sd-rule, #e9e7ec); border-radius: var(--sd-radius, 22px); padding: 18px 20px; transition: border-color 160ms ease; }
      .sd-school-card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
      .sd-school-kid { display: flex; align-items: center; gap: 12px; min-width: 0; }
      .sd-school-avatar { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; color: #ffffff; font-weight: 700; font-size: 16px; flex: none; }
      .sd-school-kid-name { font-size: 18px; font-weight: 680; letter-spacing: -0.025em; color: var(--sd-ink, #222237); overflow-wrap: anywhere; }
      .sd-school-status-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .sd-school-status-pill.is-synced { background: var(--sd-mint, #d9f4df); color: var(--sd-pine, #153b34); }
      .sd-school-status-pill.is-pending { background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); }
      .sd-school-status-pill.is-error { background: var(--sd-amber-bg, #fff0d7); color: var(--sd-amber-ink, #864512); }
      .sd-school-status-pill.is-paused { background: var(--sd-amber-bg, #fff0d7); color: var(--sd-amber-ink, #864512); }
      .sd-school-status-pill.is-disconnected { background: var(--sd-card-2, #f5f3f9); color: var(--sd-muted, #66657a); }
      .sd-school-meta { margin: 10px 0 0; font-size: 13.5px; color: var(--sd-muted, #66657a); font-variant-numeric: tabular-nums; line-height: 1.45; }
      .sd-school-alert { margin: 12px 0 0; padding: 11px 14px; border-radius: 14px; background: var(--sd-amber-bg, #fff0d7); color: var(--sd-amber-ink, #864512); font-size: 13.5px; line-height: 1.4; }
      .sd-school-links { margin-top: 14px; border-top: 1px solid var(--sd-rule, #e9e7ec); padding-top: 6px; }
      .sd-school-nav-row { width: 100%; min-height: 48px; padding: 10px 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 0; background: none; color: var(--sd-ink, #222237); border-radius: 12px; cursor: pointer; text-align: left; font: inherit; transition: background-color 150ms ease; }
      .sd-school-nav-row:hover { background: var(--sd-card-2, #f6f4fb); }
      .sd-school-nav-row-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
      .sd-school-nav-row-left strong { font-weight: 620; font-size: 15px; display: block; }
      .sd-school-nav-row-left small { display: block; color: var(--sd-muted, #66657a); font-size: 13px; margin-top: 2px; }
      .sd-school-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--sd-rule, #e9e7ec); flex-wrap: wrap; }
      .sd-school-btn { min-height: 44px; min-width: 44px; padding: 0 18px; border-radius: 999px; border: 0; font: inherit; font-size: 14px; font-weight: 620; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; transition: background-color 150ms ease, color 150ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1); }
      .sd-school-btn:active { transform: scale(0.97); }
      .sd-school-btn:disabled { opacity: 0.6; cursor: default; transform: none; }
      .sd-school-btn-primary { background: var(--sd-violet, #6943ed); color: #ffffff; }
      .sd-school-btn-primary:hover:not(:disabled) { background: var(--sd-action, #5834ce); }
      .sd-school-btn-soft { background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); }
      .sd-school-btn-soft:hover:not(:disabled) { background: #e5dcff; }
      .sd-school-btn-ghost { background: transparent; color: var(--sd-action, #5834ce); padding: 0 12px; }
      .sd-school-btn-ghost:hover:not(:disabled) { background: var(--sd-card-2, #f5f3fa); }
      .sd-school-btn-danger { background: var(--sd-danger, #b52e4d); color: #ffffff; }
      .sd-school-btn-outline { background: transparent; border: 1px solid var(--sd-rule, #d9d7e1); color: var(--sd-ink, #222237); }
      .sd-school-btn-wide { width: 100%; }
      .sd-school-cal-section { background: var(--sd-card, #ffffff); border: 1px solid var(--sd-rule, #e9e7ec); border-radius: var(--sd-radius, 22px); padding: 20px; }
      .sd-school-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
      .sd-school-cal-head h2 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.03em; color: var(--sd-ink, #222237); }
      .sd-school-cal-list { display: grid; gap: 8px; margin-top: 12px; }
      .sd-school-sub-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 14px; }
      .sd-school-sub-info { min-width: 0; }
      .sd-school-sub-info strong { display: block; font-size: 14.5px; color: var(--sd-ink, #222237); overflow-wrap: anywhere; }
      .sd-school-sub-info small { display: block; font-size: 13px; color: var(--sd-muted, #66657a); margin-top: 2px; }
      .sd-school-builtin-wrap { margin-top: 16px; border-top: 1px solid var(--sd-rule, #e9e7ec); padding-top: 12px; }
      .sd-school-builtin-summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 620; font-size: 14.5px; color: var(--sd-action, #5834ce); }
      .sd-school-builtin-grid { overflow-x: auto; margin-top: 10px; }
      .sd-school-builtin-table { width: 100%; border-collapse: collapse; font-size: 14px; }
      .sd-school-builtin-table th, .sd-school-builtin-table td { padding: 8px 6px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); text-align: left; }
      .sd-school-builtin-table th:not(:first-child), .sd-school-builtin-table td:not(:first-child) { text-align: center; width: 68px; }
      .sd-school-check-label { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; cursor: pointer; }
      .sd-school-check-label input { width: 20px; height: 20px; accent-color: var(--sd-violet, #6943ed); cursor: pointer; }
      .sd-school-privacy-note { margin-top: 16px; font-size: 13px; color: var(--sd-muted, #66657a); display: flex; align-items: center; gap: 6px; }
      .sd-school-kid-cal-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
      .sd-school-kid-cal-item { padding: 7px 12px; border-radius: 12px; background: var(--sd-card-2, #f5f3f9); color: var(--sd-ink, #222237); font-size: 13.5px; font-weight: 550; }
      dialog.sd-school-dialog { width: min(480px, calc(100vw - 28px)); max-height: 88dvh; border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 24px; padding: 0; background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); box-shadow: 0 24px 80px rgba(24, 18, 56, 0.22); }
      dialog.sd-school-dialog::backdrop { background: rgba(20, 18, 42, 0.42); backdrop-filter: blur(4px); }
      .sd-school-dlg-head { position: sticky; top: 0; background: var(--sd-card, #ffffff); padding: 18px 20px 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); }
      .sd-school-dlg-head h2 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.03em; }
      .sd-school-dlg-body { padding: 16px 20px 22px; display: grid; gap: 14px; }
      .sd-school-field { display: grid; gap: 6px; }
      .sd-school-field label { font-size: 14px; font-weight: 600; color: var(--sd-ink, #222237); }
      .sd-school-field input, .sd-school-field select { width: 100%; min-height: 46px; padding: 10px 12px; border: 1px solid var(--sd-rule, #d9d7e1); border-radius: 12px; background: var(--sd-card-2, #fbfafd); color: var(--sd-ink, #222237); font: inherit; font-size: 15px; }
      .sd-school-field input[aria-invalid="true"] { border-color: var(--sd-danger, #b52e4d); }
      .sd-field-hint { margin: 0; font-size: 13px; color: var(--sd-danger, #b52e4d); line-height: 1.35; }
      .sd-school-preview-box { padding: 12px 14px; border-radius: 14px; background: var(--sd-mint, #d9f4df); color: var(--sd-pine, #153b34); font-size: 14px; line-height: 1.45; }
      html.dark .sd-school-banner { background: rgba(166, 140, 255, 0.16); color: #d6c8ff; }
      html.dark .sd-school-btn-soft { background: rgba(166, 140, 255, 0.18); color: #d6c8ff; }
      html.dark .sd-school-btn-soft:hover:not(:disabled) { background: rgba(166, 140, 255, 0.28); }
      @media (prefers-reduced-motion: reduce) {
        .sd-school-card, .sd-school-nav-row, .sd-school-btn { transition: none !important; }
      }
    `;
    document.head.appendChild(style);
    stylesInjected = true;
  }

  function closeDialog() {
    if (activeDialog) {
      try { activeDialog.close(); } catch (_) {}
      activeDialog.remove();
      activeDialog = null;
    }
  }

  function openDialog(title, bodyHtml, onMount) {
    closeDialog();
    const dlg = document.createElement('dialog');
    dlg.className = 'sd-school-dialog sd-dialog';
    dlg.setAttribute('aria-labelledby', 'sd-school-dlg-title');
    dlg.innerHTML = `
      <div class="sd-school-dlg-head">
        <h2 id="sd-school-dlg-title">${esc(title)}</h2>
        <button type="button" class="sd-school-btn sd-school-btn-ghost" data-sd-dlg-close aria-label="Close">×</button>
      </div>
      <div class="sd-school-dlg-body">${bodyHtml}</div>
    `;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) closeDialog();
    });
    dlg.querySelector('[data-sd-dlg-close]')?.addEventListener('click', closeDialog);
    document.body.appendChild(dlg);
    activeDialog = dlg;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    if (typeof onMount === 'function') onMount(dlg);
    const firstFocus = dlg.querySelector('input, select, button:not([data-sd-dlg-close])');
    if (firstFocus && typeof firstFocus.focus === 'function') firstFocus.focus();
  }

  async function refreshAllAppSurfaces() {
    await Promise.all([
      loadSummary({ silent: true }),
      !isKid() ? loadParentStatus() : Promise.resolve(),
      !isKid() ? loadFeedsInfo() : Promise.resolve(),
    ]);
    if (typeof root.loadHomework === 'function') {
      try { await root.loadHomework(); } catch (_) {}
    }
    if (typeof root.loadFamilyEvents === 'function') {
      try { await root.loadFamilyEvents(); } catch (_) {}
    }
    if (root.FamCalendar && typeof root.FamCalendar.render === 'function') {
      try { root.FamCalendar.render(); } catch (_) {}
    } else if (typeof root.renderCalendar === 'function') {
      try { root.renderCalendar(); } catch (_) {}
    }
    if (typeof root.renderHomeworkHub === 'function') {
      try { root.renderHomeworkHub(); } catch (_) {}
    }
    if (typeof root.updateHomeworkBadge === 'function') {
      try { root.updateHomeworkBadge(); } catch (_) {}
    }
    if (root.FamToday && typeof root.FamToday.render === 'function') {
      try { root.FamToday.render(); } catch (_) {}
    } else if (typeof root.renderTodayScreen === 'function') {
      try { root.renderTodayScreen(); } catch (_) {}
    }
    render();
  }

  async function loadSummary({ silent = false } = {}) {
    state.summaryState = state.summary ? 'ready' : 'loading';
    state.summaryError = '';
    try {
      const data = await apiJson('/api/school/summary');
      state.summary = data;
      state.summaryState = 'ready';
      state.summaryError = '';
      if (typeof root.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        root.dispatchEvent(new CustomEvent('fam:school-summary', { detail: data }));
      }
      return data;
    } catch (err) {
      state.summaryState = 'error';
      state.summaryError = safeErrorText(err, 'Could not load school status.');
      if (!silent) toast(state.summaryError);
      return null;
    }
  }

  async function loadParentStatus() {
    if (isKid()) return null;
    state.statusState = state.status ? 'ready' : 'loading';
    state.statusError = '';
    try {
      const data = root.auth && typeof root.auth.getSchoolStatus === 'function'
        ? await root.auth.getSchoolStatus()
        : await apiJson('/api/school/status');
      state.status = data;
      state.statusState = 'ready';
      return data;
    } catch (err) {
      state.statusState = 'error';
      state.statusError = safeErrorText(err, 'Could not check private school connections.');
      return null;
    }
  }

  async function loadFeedsInfo() {
    if (isKid()) return null;
    state.feedsState = state.feeds ? 'ready' : 'loading';
    state.feedsError = '';
    try {
      const data = root.auth && typeof root.auth.getCalendarFeeds === 'function'
        ? await root.auth.getCalendarFeeds()
        : await apiJson('/api/calendar/feeds');
      state.feeds = data;
      state.feedsState = 'ready';
      return data;
    } catch (err) {
      state.feedsState = 'error';
      state.feedsError = safeErrorText(err, 'Could not load school calendars.');
      return null;
    }
  }

  async function refreshData() {
    if (state.loadingPromise) return state.loadingPromise;
    state.loadingPromise = (async () => {
      await Promise.all([
        loadSummary({ silent: true }),
        !isKid() ? loadParentStatus() : Promise.resolve(),
        !isKid() ? loadFeedsInfo() : Promise.resolve(),
      ]);
      state.loadingPromise = null;
      render();
    })();
    return state.loadingPromise;
  }

  function childConnectionFor(kidId) {
    const conns = (state.status && Array.isArray(state.status.feedConnections)) ? state.status.feedConnections : [];
    const fromStatus = conns.find((c) => c && c.kidId === kidId) || null;
    const summaryChild = (state.summary && Array.isArray(state.summary.children))
      ? state.summary.children.find((c) => c && c.kidId === kidId)
      : null;
    if (fromStatus) return fromStatus;
    if (!summaryChild) return null;
    return {
      kidId: summaryChild.kidId,
      connected: !!summaryChild.connected,
      lastSyncAt: summaryChild.lastSuccessAt || null,
      paused: summaryChild.status === 'paused',
      lastError: summaryChild.status === 'error' ? 'Could not refresh right now.' : null,
      homeworkCount: summaryChild.counts ? summaryChild.counts.homework : 0,
      timetableCount: summaryChild.counts ? summaryChild.counts.timetable : 0,
    };
  }

  function classifyConnection(conn) {
    if (!conn || !conn.connected) return 'disconnected';
    if (conn.paused) return 'paused';
    if (conn.lastError) return 'error';
    if (conn.lastSyncAt) return 'synced';
    return 'pending';
  }

  function statusBadgeLabel(kind, conn) {
    if (kind === 'disconnected') return 'Not connected';
    if (kind === 'paused') return 'Paused';
    if (kind === 'error') return 'Needs attention';
    if (kind === 'pending') return 'Pending first sync';
    return `Synced · ${timeAgo(conn.lastSyncAt)}`;
  }

  function openTimetable(kidId) {
    if (root.FamCalendar && typeof root.FamCalendar.openTimetable === 'function') {
      root.FamCalendar.openTimetable(kidId);
      if (root.FamSchoolDayNav && typeof root.FamSchoolDayNav.switchTab === 'function') {
        root.FamSchoolDayNav.switchTab('calendar');
      } else if (typeof root.switchNavTab === 'function') {
        root.switchNavTab('calendar');
      }
      return;
    }
    if (typeof root.switchNavTab === 'function') root.switchNavTab('calendar');
  }

  function openKidHomework(kidId) {
    if (root.FamHomework && typeof root.FamHomework.setFilter === 'function') {
      root.FamHomework.setFilter(kidId);
    } else if (typeof root.setActiveKid === 'function' && !isKid()) {
      root.activeKidId = kidId;
    }
    if (root.FamSchoolDayNav && typeof root.FamSchoolDayNav.switchTab === 'function') {
      root.FamSchoolDayNav.switchTab('homework');
    } else if (typeof root.switchNavTab === 'function') {
      root.switchNavTab('homework');
    }
  }

  async function syncChild(kidId) {
    if (isKid() || !kidId || state.syncingKids.has(kidId)) return;
    state.syncingKids.add(kidId);
    render();
    try {
      const result = await apiJson('/api/school/feeds/sync', {
        method: 'POST',
        body: JSON.stringify({ kidId }),
      });
      await refreshAllAppSurfaces();
      if (result && result.ok === false) {
        toast(safeErrorText(result.error, 'The school links need attention.'));
      } else {
        toast('School timetable and homework are up to date.');
      }
    } catch (err) {
      toast(safeErrorText(err, 'Could not sync school data. Try again later.'));
    } finally {
      state.syncingKids.delete(kidId);
      render();
    }
  }

  function openConnectModal(kidId) {
    if (isKid()) return;
    const fam = getFamily();
    const kids = (fam && Array.isArray(fam.kids)) ? fam.kids : [];
    if (!kids.length) {
      toast('Add a child profile in Settings first.');
      return;
    }
    if (!kidId) {
      if (kids.length === 1) {
        openConnectModal(kids[0].id);
        return;
      }
      const rows = kids.map((k) => {
        const conn = childConnectionFor(k.id);
        const kind = classifyConnection(conn);
        return `<button type="button" class="sd-school-nav-row" data-pick-kid="${esc(k.id)}">
          <span class="sd-school-nav-row-left">
            <span class="sd-school-avatar" style="background:${esc(kidColor(k.id))}">${esc((k.name || 'K')[0].toUpperCase())}</span>
            <span><strong>${esc(k.name)}</strong><small>${esc(statusBadgeLabel(kind, conn))}</small></span>
          </span>
          <span aria-hidden="true">›</span>
        </button>`;
      }).join('');
      openDialog('Connect school', `<p class="sd-school-meta">Choose a child to link or replace their private St Andrews Bangkok links.</p>${rows}`, (dlg) => {
        dlg.querySelectorAll('[data-pick-kid]').forEach((btn) => {
          btn.addEventListener('click', () => openConnectModal(btn.dataset.pickKid));
        });
      });
      return;
    }

    const kid = kids.find((k) => k.id === kidId);
    if (!kid) return;
    const conn = childConnectionFor(kid.id);
    const connected = !!(conn && conn.connected);
    const title = connected ? `Manage ${kid.name}'s school` : `Connect ${kid.name}'s school`;

    const body = `
      <p class="sd-school-meta">St Andrews Bangkok private feeds. Paste both links from ${esc(kid.name)}'s school profile. Saved links stay encrypted on the server and are never shown again.</p>
      <form id="sd-school-connect-form" novalidate>
        <div class="sd-school-field">
          <label for="sd-sta-hw-url">Homework link</label>
          <input id="sd-sta-hw-url" type="password" autocomplete="off" spellcheck="false" inputmode="url" placeholder="Paste childhomework.php link" required>
          <p id="sd-sta-hw-hint" class="sd-field-hint" role="alert" hidden></p>
        </div>
        <div class="sd-school-field" style="margin-top:12px">
          <label for="sd-sta-tt-url">Timetable link</label>
          <input id="sd-sta-tt-url" type="password" autocomplete="off" spellcheck="false" inputmode="url" placeholder="Paste childtimetable.php link" required>
          <p id="sd-sta-tt-hint" class="sd-field-hint" role="alert" hidden></p>
        </div>
        <p class="sd-school-meta" style="margin-top:12px">The first successful homework sync replaces ${esc(kid.name)}'s synced school homework list while keeping any manually added assignments.</p>
        <p id="sd-sta-general-err" class="sd-field-hint" role="alert" hidden style="margin-top:8px"></p>
        <div style="display:grid;gap:10px;margin-top:14px">
          <button type="submit" id="sd-sta-submit" class="sd-school-btn sd-school-btn-primary sd-school-btn-wide">${connected ? 'Replace links and sync' : 'Connect and sync'}</button>
          ${connected ? `<button type="button" id="sd-sta-disconnect-open" class="sd-school-btn sd-school-btn-outline sd-school-btn-wide" style="color:var(--sd-danger,#b52e4d)">Disconnect ${esc(kid.name)}</button>` : ''}
        </div>
      </form>
    `;

    openDialog(title, body, (dlg) => {
      const form = dlg.querySelector('#sd-school-connect-form');
      const hwInput = dlg.querySelector('#sd-sta-hw-url');
      const ttInput = dlg.querySelector('#sd-sta-tt-url');
      const hwHint = dlg.querySelector('#sd-sta-hw-hint');
      const ttHint = dlg.querySelector('#sd-sta-tt-hint');
      const genErr = dlg.querySelector('#sd-sta-general-err');
      const submitBtn = dlg.querySelector('#sd-sta-submit');
      const disconnectBtn = dlg.querySelector('#sd-sta-disconnect-open');

      const setHints = (hints) => {
        hwHint.textContent = hints.homeworkHint || '';
        hwHint.hidden = !hints.homeworkHint;
        hwInput.setAttribute('aria-invalid', hints.homeworkHint ? 'true' : 'false');
        ttHint.textContent = hints.timetableHint || '';
        ttHint.hidden = !hints.timetableHint;
        ttInput.setAttribute('aria-invalid', hints.timetableHint ? 'true' : 'false');
        genErr.textContent = hints.generalHint || '';
        genErr.hidden = !hints.generalHint;
      };

      if (disconnectBtn) {
        disconnectBtn.addEventListener('click', () => openDisconnectModal(kid));
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const hwVal = hwInput.value.trim();
        const ttVal = ttInput.value.trim();
        const check = validateFeedPair(hwVal, ttVal);
        if (!check.ok) {
          setHints(check);
          return;
        }
        setHints({});
        submitBtn.disabled = true;
        submitBtn.textContent = 'Connecting...';
        try {
          const result = await apiJson('/api/school/feeds', {
            method: 'POST',
            body: JSON.stringify({ kidId: kid.id, homeworkUrl: hwVal, timetableUrl: ttVal }),
          });
          hwInput.value = '';
          ttInput.value = '';
          closeDialog();
          await refreshAllAppSurfaces();
          if (result && result.sync && !result.sync.ok) {
            toast(`Links saved. ${safeErrorText(result.sync.error, 'The first sync needs attention.')}`);
          } else {
            toast(`${kid.name}'s school timetable and homework are connected.`);
          }
        } catch (err) {
          setHints(mapServerErrorToFieldHints(err && err.message));
        } finally {
          if (submitBtn.isConnected) {
            submitBtn.disabled = false;
            submitBtn.textContent = connected ? 'Replace links and sync' : 'Connect and sync';
          }
        }
      });
    });
  }

  function openDisconnectModal(kid) {
    if (isKid() || !kid) return;
    openDialog(
      `Disconnect ${kid.name}?`,
      `<p class="sd-school-meta" style="margin-top:0">This disconnects ${esc(kid.name)}'s private St Andrews Bangkok links and removes <strong>${esc(kid.name)}'s</strong> synced school homework and class timetable.</p>
       <p class="sd-school-meta">Manually added homework and family calendar events will stay, and other children's feeds are untouched.</p>
       <p id="sd-sta-disconnect-err" class="sd-field-hint" role="alert" hidden></p>
       <div style="display:grid;gap:10px;margin-top:6px">
         <button type="button" id="sd-sta-disconnect-confirm" class="sd-school-btn sd-school-btn-danger sd-school-btn-wide">Disconnect ${esc(kid.name)}</button>
         <button type="button" id="sd-sta-disconnect-cancel" class="sd-school-btn sd-school-btn-outline sd-school-btn-wide">Keep connected</button>
       </div>`,
      (dlg) => {
        const confirmBtn = dlg.querySelector('#sd-sta-disconnect-confirm');
        const cancelBtn = dlg.querySelector('#sd-sta-disconnect-cancel');
        const errEl = dlg.querySelector('#sd-sta-disconnect-err');
        cancelBtn.addEventListener('click', () => openConnectModal(kid.id));
        confirmBtn.addEventListener('click', async () => {
          confirmBtn.disabled = true;
          confirmBtn.textContent = 'Disconnecting...';
          errEl.hidden = true;
          try {
            await apiJson('/api/school/feeds/disconnect', {
              method: 'POST',
              body: JSON.stringify({ kidId: kid.id }),
            });
            closeDialog();
            await refreshAllAppSurfaces();
            toast(`Disconnected ${kid.name}'s school feeds.`);
          } catch (err) {
            errEl.textContent = safeErrorText(err, 'Could not disconnect school feeds. Try again later.');
            errEl.hidden = false;
            confirmBtn.disabled = false;
            confirmBtn.textContent = `Disconnect ${kid.name}`;
          }
        });
      }
    );
  }

  function openUnsubscribeConfirmModal({ subscriptionId, kidId, feedId, label, kidName }) {
    if (isKid()) return;
    openDialog(
      `Remove ${label}?`,
      `<p class="sd-school-meta" style="margin-top:0">Removing <strong>${esc(label)}</strong>${kidName ? ` for <strong>${esc(kidName)}</strong>` : ''} removes all synced events from that calendar from your family schedule.</p>
       <p class="sd-school-meta">Manual family events and private child homework/timetable connections stay untouched.</p>
       <p id="sd-cal-unsub-err" class="sd-field-hint" role="alert" hidden></p>
       <div style="display:grid;gap:10px;margin-top:6px">
         <button type="button" id="sd-cal-unsub-confirm" class="sd-school-btn sd-school-btn-danger sd-school-btn-wide">Remove calendar</button>
         <button type="button" id="sd-cal-unsub-cancel" class="sd-school-btn sd-school-btn-outline sd-school-btn-wide">Cancel</button>
       </div>`,
      (dlg) => {
        const btn = dlg.querySelector('#sd-cal-unsub-confirm');
        const cancel = dlg.querySelector('#sd-cal-unsub-cancel');
        const errEl = dlg.querySelector('#sd-cal-unsub-err');
        cancel.addEventListener('click', () => { closeDialog(); render(); });
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          btn.textContent = 'Removing...';
          errEl.hidden = true;
          try {
            await apiJson('/api/calendar/feeds/unsubscribe', {
              method: 'POST',
              body: JSON.stringify(subscriptionId ? { subscriptionId } : { kidId, feedId }),
            });
            closeDialog();
            await syncAllCalendarFeeds({ force: true, silent: true });
            toast(`Removed ${label}.`);
          } catch (err) {
            errEl.textContent = (err && err.message) || 'Could not remove that calendar.';
            errEl.hidden = false;
            btn.disabled = false;
            btn.textContent = 'Remove calendar';
          }
        });
      }
    );
  }

  function openAddCustomCalendarModal() {
    if (isKid()) return;
    const fam = getFamily();
    const kids = (fam && Array.isArray(fam.kids)) ? fam.kids : [];
    if (!kids.length) {
      toast('Add a child profile first.');
      return;
    }
    let preview = null;
    openDialog(
      'Add a school or club calendar',
      `<p class="sd-school-meta" style="margin-top:0">Preview an https:// or webcal:// iCal feed before subscribing. This imports calendar events only; private homework stays separate.</p>
       <div class="sd-school-field">
         <label for="sd-custom-cal-url">Calendar link</label>
         <input id="sd-custom-cal-url" type="url" autocomplete="off" spellcheck="false" placeholder="https://... or webcal://...">
       </div>
       <button type="button" id="sd-custom-cal-preview-btn" class="sd-school-btn sd-school-btn-soft sd-school-btn-wide">Preview calendar</button>
       <p id="sd-custom-cal-err" class="sd-field-hint" role="alert" hidden></p>
       <div id="sd-custom-cal-preview-box" class="sd-school-preview-box" hidden></div>
       <form id="sd-custom-cal-form" hidden>
         <div class="sd-school-field">
           <label for="sd-custom-cal-kid">Child</label>
           <select id="sd-custom-cal-kid">${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('')}</select>
         </div>
         <div class="sd-school-field" style="margin-top:10px">
           <label for="sd-custom-cal-name">Calendar name</label>
           <input id="sd-custom-cal-name" type="text" maxlength="80" placeholder="School or club calendar">
         </div>
         <button type="submit" id="sd-custom-cal-save" class="sd-school-btn sd-school-btn-primary sd-school-btn-wide" style="margin-top:14px">Subscribe</button>
       </form>`,
      (dlg) => {
        const urlInput = dlg.querySelector('#sd-custom-cal-url');
        const previewBtn = dlg.querySelector('#sd-custom-cal-preview-btn');
        const errEl = dlg.querySelector('#sd-custom-cal-err');
        const previewBox = dlg.querySelector('#sd-custom-cal-preview-box');
        const form = dlg.querySelector('#sd-custom-cal-form');
        const kidSelect = dlg.querySelector('#sd-custom-cal-kid');
        const nameInput = dlg.querySelector('#sd-custom-cal-name');
        const saveBtn = dlg.querySelector('#sd-custom-cal-save');

        previewBtn.addEventListener('click', async () => {
          const url = urlInput.value.trim();
          errEl.hidden = true;
          previewBox.hidden = true;
          form.hidden = true;
          preview = null;
          if (!url) {
            errEl.textContent = 'Paste a calendar link first.';
            errEl.hidden = false;
            return;
          }
          previewBtn.disabled = true;
          previewBtn.textContent = 'Checking calendar...';
          try {
            const res = await apiJson('/api/calendar/feeds/preview', {
              method: 'POST',
              body: JSON.stringify({ url }),
            });
            preview = res;
            const samples = Array.isArray(res.sampleTitles) && res.sampleTitles.length
              ? `<div style="margin-top:6px;font-size:13px">Upcoming examples: ${res.sampleTitles.slice(0, 3).map((t) => `"${esc(t)}"`).join(', ')}</div>`
              : '';
            previewBox.innerHTML = `<strong>${esc(res.calendarName || 'Calendar found')}</strong> · ${Number(res.count) || 0} event${res.count === 1 ? '' : 's'}${samples}`;
            previewBox.hidden = false;
            nameInput.value = res.calendarName || '';
            form.hidden = false;
          } catch (err) {
            errEl.textContent = (err && err.message) || 'Could not preview that calendar.';
            errEl.hidden = false;
          } finally {
            previewBtn.disabled = false;
            previewBtn.textContent = 'Preview calendar';
          }
        });

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (!preview || !preview.ok) return;
          errEl.hidden = true;
          saveBtn.disabled = true;
          saveBtn.textContent = 'Subscribing...';
          try {
            await apiJson('/api/calendar/feeds/subscribe', {
              method: 'POST',
              body: JSON.stringify({
                kidId: kidSelect.value,
                customUrl: preview.normalizedUrl,
                customName: nameInput.value.trim() || preview.calendarName || 'School calendar',
              }),
            });
            closeDialog();
            await syncAllCalendarFeeds({ force: true, silent: false });
            toast('School calendar subscribed.');
          } catch (err) {
            errEl.textContent = (err && err.message) || 'Could not subscribe to that calendar.';
            errEl.hidden = false;
            saveBtn.disabled = false;
            saveBtn.textContent = 'Subscribe';
          }
        });
      }
    );
  }

  async function syncAllCalendarFeeds({ force = true, silent = false } = {}) {
    if (isKid()) return;
    state.syncingAllFeeds = true;
    render();
    try {
      const result = await apiJson('/api/calendar/sync', {
        method: 'POST',
        body: JSON.stringify({ force }),
      });
      state.syncErrors = Array.isArray(result && result.errors) ? result.errors : [];
      if (typeof root.schoolEvents !== 'undefined') root.schoolEvents = (result && result.events) || [];
      if (typeof root.schoolSyncErrors !== 'undefined') root.schoolSyncErrors = state.syncErrors;
      await refreshAllAppSurfaces();
      if (!silent) {
        if (state.syncErrors.length) toast(`Couldn't refresh ${state.syncErrors.map((e) => e.label).join(', ')}.`);
        else toast('School calendars refreshed.');
      }
    } catch (err) {
      state.feedsError = (err && err.message) || 'Could not sync school calendars.';
      if (!silent) toast(state.feedsError);
    } finally {
      state.syncingAllFeeds = false;
      render();
    }
  }

  async function toggleBuiltinFeed(kidId, feedId, feedName, kidName, checked) {
    if (isKid()) return;
    if (!checked) {
      openUnsubscribeConfirmModal({ kidId, feedId, label: feedName, kidName });
      return;
    }
    try {
      await apiJson('/api/calendar/feeds/subscribe', {
        method: 'POST',
        body: JSON.stringify({ kidId, feedId }),
      });
      await syncAllCalendarFeeds({ force: true, silent: true });
      toast(`Subscribed ${kidName} to ${feedName}.`);
    } catch (err) {
      toast((err && err.message) || 'Could not subscribe.');
      render();
    }
  }

  function renderParentView(container) {
    const fam = getFamily();
    const kids = (fam && Array.isArray(fam.kids)) ? fam.kids : [];
    const encryptionMissing = state.status && state.status.feedEncryptionAvailable === false;

    const cardsHtml = !kids.length
      ? `<div class="sd-school-card"><p class="sd-school-meta" style="margin-top:0">Add a child profile in Family settings to link St Andrews Bangkok homework and timetable feeds.</p></div>`
      : encryptionMissing
        ? `<div class="sd-school-card"><p class="sd-school-alert" style="margin-top:0">Secure storage is not configured on this server, so private school links cannot be saved.</p></div>`
        : kids.map((kid) => {
          const conn = childConnectionFor(kid.id);
          const kind = classifyConnection(conn);
          const connected = kind !== 'disconnected';
          const syncing = state.syncingKids.has(kid.id);
          const hwCount = conn ? (Number(conn.homeworkCount) || 0) : 0;
          const ttCount = conn ? (Number(conn.timetableCount) || 0) : 0;
          const countsLine = connected && (conn.lastSyncAt || hwCount || ttCount)
            ? `${hwCount} homework · ${ttCount} timetable ${ttCount === 1 ? 'entry' : 'entries'}${conn.lastSyncAt ? ` · Last synced ${timeAgo(conn.lastSyncAt)}` : ''}`
            : kind === 'pending' ? 'Waiting for initial import' : 'Not linked yet';

          const issueText = kind === 'paused'
            ? safeErrorText(conn.lastError, 'Private links are paused. Replace links in Manage.')
            : kind === 'error'
              ? safeErrorText(conn.lastError, 'Last refresh had a problem. Showing the last known counts.')
              : '';

          return `<section class="sd-school-card" aria-labelledby="sd-school-kid-${esc(kid.id)}">
            <div class="sd-school-card-top">
              <div class="sd-school-kid">
                <span class="sd-school-avatar" style="background:${esc(kidColor(kid.id))}" aria-hidden="true">${esc((kid.name || 'K')[0].toUpperCase())}</span>
                <strong id="sd-school-kid-${esc(kid.id)}" class="sd-school-kid-name">${esc(kid.name)}</strong>
              </div>
              <span class="sd-school-status-pill is-${esc(kind)}" role="status">${esc(statusBadgeLabel(kind, conn))}</span>
            </div>
            <p class="sd-school-meta">${esc(countsLine)}</p>
            ${issueText ? `<div class="sd-school-alert" role="alert">${esc(issueText)}</div>` : ''}
            ${connected ? `
              <div class="sd-school-links">
                <button type="button" class="sd-school-nav-row" data-school-action="homework" data-kid-id="${esc(kid.id)}">
                  <span class="sd-school-nav-row-left">
                    <span><strong>Homework</strong><small>${hwCount} synced ${hwCount === 1 ? 'assignment' : 'assignments'}</small></span>
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
                <button type="button" class="sd-school-nav-row" data-school-action="timetable" data-kid-id="${esc(kid.id)}">
                  <span class="sd-school-nav-row-left">
                    <span><strong>Class timetable</strong><small>Open ${esc(kid.name)}'s lessons in Calendar</small></span>
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
              </div>
              <div class="sd-school-actions">
                <button type="button" class="sd-school-btn sd-school-btn-soft" data-school-action="sync" data-kid-id="${esc(kid.id)}" ${syncing ? 'disabled' : ''}>${syncing ? 'Syncing...' : 'Sync now'}</button>
                <button type="button" class="sd-school-btn sd-school-btn-ghost" data-school-action="manage" data-kid-id="${esc(kid.id)}">Manage</button>
              </div>
            ` : `
              <div style="margin-top:14px">
                <button type="button" class="sd-school-btn sd-school-btn-primary sd-school-btn-wide" data-school-action="manage" data-kid-id="${esc(kid.id)}">Connect school</button>
              </div>
            `}
          </section>`;
        }).join('');

    const subs = (state.feeds && Array.isArray(state.feeds.subscriptions)) ? state.feeds.subscriptions : [];
    const builtin = (state.feeds && Array.isArray(state.feeds.builtin)) ? state.feeds.builtin : [];
    const feedErrors = state.syncErrors.length ? state.syncErrors : (Array.isArray(root.schoolSyncErrors) ? root.schoolSyncErrors : []);

    const subsHtml = subs.length
      ? `<div class="sd-school-cal-list">${subs.map((sub) => {
        const kid = kids.find((k) => k.id === sub.kidId);
        const label = sub.customName || sub.label || 'School calendar';
        const kidName = kid ? kid.name : '';
        return `<div class="sd-school-sub-row">
          <div class="sd-school-sub-info">
            <strong>${esc(label)}${sub.deadline ? ' (deadlines)' : ''}</strong>
            <small>${esc(kidName || 'Family')}${sub.customUrl ? ' · Custom iCal' : ' · St Andrews'}</small>
          </div>
          <button type="button" class="sd-school-btn sd-school-btn-ghost" data-school-action="unsub" data-sub-id="${esc(sub.id)}" data-sub-label="${esc(label)}" data-kid-name="${esc(kidName)}" style="color:var(--sd-danger,#b52e4d)">Remove</button>
        </div>`;
      }).join('')}</div>`
      : '<p class="sd-school-meta">No public or club calendars subscribed yet.</p>';

    const builtinHtml = (builtin.length && kids.length) ? `
      <details class="sd-school-builtin-wrap">
        <summary class="sd-school-builtin-summary">Built-in St Andrews calendars</summary>
        <div class="sd-school-builtin-grid">
          <table class="sd-school-builtin-table">
            <thead>
              <tr><th>Calendar</th>${kids.map((k) => `<th style="color:${esc(kidColor(k.id))}">${esc(k.name)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${builtin.map((feed) => `<tr>
                <td>${esc(feed.name)}${feed.deadline ? ' <small style="display:inline">(deadlines)</small>' : ''}</td>
                ${kids.map((k) => {
                  const active = subs.some((s) => s.kidId === k.id && s.feedId === feed.id);
                  return `<td><label class="sd-school-check-label" aria-label="${esc(feed.name)} for ${esc(k.name)}"><input type="checkbox" data-builtin-toggle="1" data-kid-id="${esc(k.id)}" data-kid-name="${esc(k.name)}" data-feed-id="${esc(feed.id)}" data-feed-name="${esc(feed.name)}" ${active ? 'checked' : ''}></label></td>`;
                }).join('')}
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </details>
    ` : '';

    const calErrorBanner = state.feedsError
      ? `<div class="sd-school-alert" role="alert">${esc(state.feedsError)}</div>`
      : feedErrors.length
        ? `<div class="sd-school-alert" role="alert">Calendar feed issue: ${feedErrors.map((e) => `${esc(e.label || 'Feed')} (${esc(e.error || 'error')})`).join(', ')}</div>`
        : '';

    container.innerHTML = `
      <div class="sd-school-wrap">
        <div class="sd-school-head">
          <h1>School</h1>
          <button type="button" class="sd-school-btn sd-school-btn-soft" data-school-action="connect-any">Connect</button>
        </div>
        <div class="sd-school-banner">
          <div class="sd-school-banner-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          </div>
          <div>
            <h2>St Andrews Bangkok</h2>
            <p>Private homework, class timetable, and school calendars</p>
          </div>
        </div>
        ${state.statusState === 'error' ? `<div class="sd-school-alert" role="alert" style="margin-bottom:16px">${esc(state.statusError)} <button type="button" class="sd-school-btn sd-school-btn-ghost" data-school-action="retry-status">Retry</button></div>` : ''}
        <div class="sd-school-cards">${cardsHtml}</div>
        <section class="sd-school-cal-section" aria-labelledby="sd-school-cals-title">
          <div class="sd-school-cal-head">
            <div>
              <h2 id="sd-school-cals-title">School calendars</h2>
              <p class="sd-school-meta" style="margin-top:2px">Term dates, sports, and club iCal feeds${state.feeds && state.feeds.lastSyncAt ? ` · Updated ${timeAgo(state.feeds.lastSyncAt)}` : ''}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="sd-school-btn sd-school-btn-ghost" data-school-action="sync-feeds" ${state.syncingAllFeeds ? 'disabled' : ''}>${state.syncingAllFeeds ? 'Refreshing...' : 'Refresh'}</button>
              <button type="button" class="sd-school-btn sd-school-btn-soft" data-school-action="add-calendar">Add calendar</button>
            </div>
          </div>
          ${calErrorBanner}
          ${subsHtml}
          ${builtinHtml}
        </section>
        <p class="sd-school-privacy-note">Read-only school connections. Private feed links are stored encrypted on the server and never shown again.</p>
      </div>
    `;

    container.querySelectorAll('[data-school-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.schoolAction;
        const kidId = btn.dataset.kidId;
        if (act === 'connect-any') openConnectModal();
        else if (act === 'manage') openConnectModal(kidId);
        else if (act === 'sync') syncChild(kidId);
        else if (act === 'timetable') openTimetable(kidId);
        else if (act === 'homework') openKidHomework(kidId);
        else if (act === 'retry-status') refreshData();
        else if (act === 'add-calendar') openAddCustomCalendarModal();
        else if (act === 'sync-feeds') syncAllCalendarFeeds({ force: true, silent: false });
        else if (act === 'unsub') {
          openUnsubscribeConfirmModal({
            subscriptionId: btn.dataset.subId,
            label: btn.dataset.subLabel,
            kidName: btn.dataset.kidName,
          });
        }
      });
    });

    container.querySelectorAll('input[data-builtin-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        toggleBuiltinFeed(cb.dataset.kidId, cb.dataset.feedId, cb.dataset.feedName, cb.dataset.kidName, cb.checked);
      });
    });
  }

  function renderKidView(container) {
    const child = (state.summary && Array.isArray(state.summary.children) && state.summary.children[0]) || null;
    const myKidId = child ? child.kidId : (root.sessionUser && root.sessionUser.kidId) || '';
    const myName = (child && child.name) || (root.sessionUser && root.sessionUser.name) || 'My school';
    const status = child ? child.status : 'disconnected';
    const lastSuccessAt = child && child.lastSuccessAt;
    const calendars = (child && Array.isArray(child.calendars)) ? child.calendars : [];

    const pillClass = status === 'synced' ? 'is-synced'
      : status === 'pending' ? 'is-pending'
        : (status === 'error' || status === 'paused') ? 'is-error' : 'is-disconnected';
    const pillText = status === 'synced' ? `Synced${lastSuccessAt ? ` · ${timeAgo(lastSuccessAt)}` : ''}`
      : status === 'pending' ? 'Waiting for first sync'
        : status === 'paused' ? 'Paused'
          : status === 'error' ? 'Needs a parent check'
            : 'Not connected';

    const helpNote = (status === 'disconnected' || status === 'error' || status === 'paused')
      ? '<p class="sd-school-meta">Ask a parent to connect or check your school links.</p>'
      : '';

    container.innerHTML = `
      <div class="sd-school-wrap">
        <div class="sd-school-head">
          <h1>My school</h1>
        </div>
        <div class="sd-school-banner">
          <div class="sd-school-banner-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          </div>
          <div>
            <h2>St Andrews Bangkok</h2>
            <p>${esc(myName)}'s classes and school calendars</p>
          </div>
        </div>
        ${state.summaryState === 'error' ? `<div class="sd-school-alert" role="alert">${esc(state.summaryError)} <button type="button" class="sd-school-btn sd-school-btn-ghost" data-kid-school="retry">Try again</button></div>` : ''}
        <section class="sd-school-card">
          <div class="sd-school-card-top">
            <div class="sd-school-kid">
              <span class="sd-school-avatar" style="background:${esc(kidColor(myKidId))}" aria-hidden="true">${esc((myName || 'M')[0].toUpperCase())}</span>
              <strong class="sd-school-kid-name">${esc(myName)}</strong>
            </div>
            <span class="sd-school-status-pill ${esc(pillClass)}" role="status">${esc(pillText)}</span>
          </div>
          ${helpNote}
          <div class="sd-school-links">
            <button type="button" class="sd-school-nav-row" data-kid-school="timetable">
              <span class="sd-school-nav-row-left">
                <span><strong>Class timetable</strong><small>See your lessons in Calendar</small></span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
            <button type="button" class="sd-school-nav-row" data-kid-school="homework">
              <span class="sd-school-nav-row-left">
                <span><strong>My homework</strong><small>See open assignments</small></span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </section>
        <section class="sd-school-cal-section" aria-labelledby="sd-kid-cals-title">
          <div class="sd-school-cal-head">
            <h2 id="sd-kid-cals-title">School calendars</h2>
          </div>
          ${calendars.length
            ? `<div class="sd-school-kid-cal-list">${calendars.map((name) => `<span class="sd-school-kid-cal-item">${esc(name)}</span>`).join('')}</div>`
            : '<p class="sd-school-meta" style="margin-top:0">No extra school calendars added yet.</p>'}
        </section>
      </div>
    `;

    container.querySelector('[data-kid-school="timetable"]')?.addEventListener('click', () => openTimetable(myKidId));
    container.querySelector('[data-kid-school="homework"]')?.addEventListener('click', () => openKidHomework(myKidId));
    container.querySelector('[data-kid-school="retry"]')?.addEventListener('click', () => refreshData());
  }

  function render() {
    if (typeof document === 'undefined') return;
    injectStyles();
    const container = document.getElementById('tab-school');
    if (!container) return;

    if (state.summaryState === 'idle') {
      refreshData();
    }
    if (isKid()) renderKidView(container);
    else renderParentView(container);
  }

  function getSummary() {
    return state.summary;
  }

  function reset() {
    closeDialog();
    state.summary = null;
    state.summaryState = 'idle';
    state.summaryError = '';
    state.status = null;
    state.statusState = 'idle';
    state.statusError = '';
    state.feeds = null;
    state.feedsState = 'idle';
    state.feedsError = '';
    state.syncErrors = [];
    state.syncingKids.clear();
    state.syncingAllFeeds = false;
    state.loadingPromise = null;
  }

  const api = {
    render,
    loadSummary,
    getSummary,
    openConnectModal,
    refreshData,
    reset,
    validateFeedPair,
    classifyConnection,
  };

  root.FamSchool = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
