(function (rootScope) {
  'use strict';

  var DAY_MS = 86400000;
  var WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var REPEAT_OPTIONS = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Every day' },
    { value: 'weekly', label: 'Every week' },
    { value: 'biweekly', label: 'Every 2 weeks' },
    { value: 'monthly', label: 'Every month' },
  ];
  var CATEGORY_OPTIONS = [
    { value: 'school', label: 'School' },
    { value: 'sports', label: 'Sports' },
    { value: 'arts', label: 'Arts' },
    { value: 'social', label: 'Social' },
    { value: 'other', label: 'Other' },
  ];

  // ---------- Pure Civil Date Helpers (UTC-based, DST-safe) ----------

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseDateKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '').trim());
    if (!m) return null;
    var year = Number(m[1]);
    var month = Number(m[2]);
    var day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    var dt = new Date(0);
    dt.setUTCHours(0, 0, 0, 0);
    dt.setUTCFullYear(year, month - 1, day);
    if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
      return null;
    }
    return { year: year, month: month, day: day };
  }

  function formatDateKey(year, month, day) {
    var dt = new Date(0);
    dt.setUTCHours(0, 0, 0, 0);
    dt.setUTCFullYear(year, month - 1, day);
    return String(dt.getUTCFullYear()).padStart(4, '0') + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function dateKeyToUtcMs(key) {
    var p = parseDateKey(key);
    if (!p) return NaN;
    var dt = new Date(0);
    dt.setUTCHours(0, 0, 0, 0);
    dt.setUTCFullYear(p.year, p.month - 1, p.day);
    return dt.getTime();
  }

  function utcMsToDateKey(ms) {
    var dt = new Date(ms);
    return String(dt.getUTCFullYear()).padStart(4, '0') + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function todayDateKey(now) {
    var d = now instanceof Date ? now : new Date();
    return String(d.getFullYear()).padStart(4, '0') + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(dateKey, deltaDays) {
    var ms = dateKeyToUtcMs(dateKey);
    if (!Number.isFinite(ms)) return null;
    return utcMsToDateKey(ms + Number(deltaDays || 0) * DAY_MS);
  }

  function diffDays(fromKey, toKey) {
    var a = dateKeyToUtcMs(fromKey);
    var b = dateKeyToUtcMs(toKey);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    return Math.round((b - a) / DAY_MS);
  }

  function mondayOf(input) {
    var key = input instanceof Date ? todayDateKey(input) : String(input || '');
    var ms = dateKeyToUtcMs(key);
    if (!Number.isFinite(ms)) return null;
    var dow = new Date(ms).getUTCDay(); // 0=Sun..6=Sat
    var offset = (dow + 6) % 7; // Mon=0..Sun=6
    return utcMsToDateKey(ms - offset * DAY_MS);
  }

  function daysInMonth(year, month) {
    var dt = new Date(0);
    dt.setUTCHours(0, 0, 0, 0);
    dt.setUTCFullYear(year, month, 0);
    return dt.getUTCDate();
  }

  function shiftMonth(dateKey, deltaMonths) {
    var p = parseDateKey(dateKey);
    if (!p) return null;
    var totalMonths = p.year * 12 + (p.month - 1) + Number(deltaMonths || 0);
    var targetYear = Math.floor(totalMonths / 12);
    var targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
    var maxDay = daysInMonth(targetYear, targetMonth);
    var targetDay = Math.min(p.day, maxDay);
    return formatDateKey(targetYear, targetMonth, targetDay);
  }

  function monthGridRange(dateKey) {
    var p = parseDateKey(dateKey);
    if (!p) return null;
    var monthStartKey = formatDateKey(p.year, p.month, 1);
    var nextMonthStartKey = shiftMonth(monthStartKey, 1);
    var gridStartKey = mondayOf(monthStartKey);
    var totalSpan = diffDays(gridStartKey, nextMonthStartKey);
    var weeks = Math.ceil(totalSpan / 7);
    var days = [];
    for (var i = 0; i < weeks * 7; i += 1) {
      days.push(addDays(gridStartKey, i));
    }
    return {
      monthStartKey: monthStartKey,
      nextMonthStartKey: nextMonthStartKey,
      gridStartKey: gridStartKey,
      weeks: weeks,
      days: days,
    };
  }

  function formatUtcDate(dateKey, opts) {
    var ms = dateKeyToUtcMs(dateKey);
    if (!Number.isFinite(ms)) return String(dateKey || '');
    return new Date(ms).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, opts));
  }

  // ---------- Time & Event Normalization Helpers ----------

  function parseMinutes(value) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim());
    if (!m) return null;
    var h = Number(m[1]);
    var min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  }

  function minutesToFieldTime(mins) {
    var clamped = Math.max(0, Math.min(1439, Math.round(mins)));
    return pad2(Math.floor(clamped / 60)) + ':' + pad2(clamped % 60);
  }

  function formatTime12(timeStr) {
    var mins = parseMinutes(timeStr);
    if (mins === null) return '';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h >= 12 ? 'PM' : 'AM';
    var hr = h % 12 || 12;
    return hr + ':' + pad2(m) + ' ' + suffix;
  }

  function formatAxisHour(hour) {
    var h = Number(hour) % 24;
    var suffix = h >= 12 ? 'pm' : 'am';
    var hr = h % 12 || 12;
    return hr + ' ' + suffix;
  }

  function formatTimeRange(ev) {
    if (!ev || !ev.time || parseMinutes(ev.time) === null) return 'All day';
    var start = formatTime12(ev.time);
    var end = ev.endTime && parseMinutes(ev.endTime) !== null ? formatTime12(ev.endTime) : '';
    return end ? start + ' - ' + end : start;
  }

  function isTimetableEntry(ev) {
    if (!ev) return false;
    if (ev.sourceType === 'timetable' || ev.source === 'timetable-import') return true;
    if (ev.isTimetable === true || ev.feedId === 'sta-child-timetable') return true;
    if (ev.category === 'school' && ev.notes === 'Timetable') return true;
    var notes = String(ev.notes || '');
    return ev.category === 'school'
      && notes.indexOf('Import warning') === 0
      && notes.indexOf('Raw values') >= 0
      && notes.indexOf('; period:') >= 0;
  }

  function eventIntersectsRange(ev, fromKey, toKey) {
    if (!ev || !ev.date) return false;
    var end = ev.endDate && ev.endDate >= ev.date ? ev.endDate : ev.date;
    return ev.date <= toKey && end >= fromKey;
  }

  // Filter events, guesses, and homework consistently across parent/kid/timetable modes.
  function filterCalendarItems(sources, opts) {
    var options = opts || {};
    var isKid = !!options.isKid;
    var sessionKidId = options.sessionKidId || null;
    var personId = isKid ? sessionKidId : (options.personId || null);
    var showDue = options.showDue !== false;
    var timetableOnly = !!options.timetableOnly;
    var dateKey = options.dateKey || null;
    var fromKey = options.from || dateKey || null;
    var toKey = options.to || dateKey || null;

    var rawEvents = Array.isArray(sources)
      ? sources.filter(function (x) { return x && !x.isHomework && x.dueDate == null; })
      : (sources && Array.isArray(sources.events) ? sources.events : []);
    var rawHomework = Array.isArray(sources)
      ? sources.filter(function (x) { return x && (x.isHomework || (x.dueDate != null && x.date == null)); })
      : (sources && Array.isArray(sources.homework) ? sources.homework : []);
    var rawGuesses = (!Array.isArray(sources) && sources && Array.isArray(sources.guesses)) ? sources.guesses : [];

    var events = rawEvents.filter(function (ev) {
      if (!ev || ev.deleted) return false;
      var isTT = isTimetableEntry(ev);
      if (timetableOnly !== isTT) return false;
      if (isKid) {
        if (!sessionKidId) {
          if (ev.kidId) return false;
        } else if (ev.kidId && ev.kidId !== sessionKidId) {
          return false;
        }
      } else if (personId) {
        if (timetableOnly) {
          if (ev.kidId !== personId) return false;
        } else if (ev.kidId && ev.kidId !== personId) {
          return false;
        }
      }
      if (fromKey && toKey && !eventIntersectsRange(ev, fromKey, toKey)) return false;
      return true;
    });

    if (!isKid && !timetableOnly && rawGuesses.length) {
      rawGuesses.forEach(function (g) {
        if (!g || g.deleted) return;
        if (personId && g.kidId != null && g.kidId !== personId) return;
        if (fromKey && toKey && !eventIntersectsRange(g, fromKey, toKey)) return;
        events.push(Object.assign({ isGuess: true }, g));
      });
    }

    var homework = (!showDue || timetableOnly) ? [] : rawHomework.filter(function (hw) {
      if (!hw || hw.status === 'done' || !hw.dueDate) return false;
      if (isKid) {
        if (!sessionKidId || hw.kidId !== sessionKidId) return false;
      } else if (personId && hw.kidId !== personId) {
        return false;
      }
      if (fromKey && toKey && (hw.dueDate < fromKey || hw.dueDate > toKey)) return false;
      return true;
    });

    events.sort(function (a, b) {
      var ma = parseMinutes(a.time);
      var mb = parseMinutes(b.time);
      var sa = ma === null ? -1 : ma;
      var sb = mb === null ? -1 : mb;
      if (a.date !== b.date) return String(a.date).localeCompare(String(b.date));
      if (sa !== sb) return sa - sb;
      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    homework.sort(function (a, b) {
      if (a.dueDate !== b.dueDate) return String(a.dueDate).localeCompare(String(b.dueDate));
      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    return {
      events: events,
      homework: homework,
      all: events.concat(homework.map(function (hw) { return Object.assign({ isHomework: true }, hw); })),
    };
  }

  function weekAxisStartHour(events) {
    var minHour = 7;
    (events || []).forEach(function (ev) {
      var mins = parseMinutes(ev && ev.time);
      if (mins === null) return;
      var hr = Math.floor(mins / 60);
      if (hr < minHour) minHour = hr;
    });
    return Math.max(0, minHour);
  }

  // Partition timed events into non-overlapping horizontal lanes per connected component.
  // Adjacent intervals where prev.end === next.start do NOT overlap and keep full width.
  function layoutConcurrentEvents(rawItems) {
    var normalized = (rawItems || []).map(function (item, idx) {
      var ev = item && item.ev ? item.ev : item;
      var start = typeof item.start === 'number' ? item.start : parseMinutes(ev && ev.time);
      if (start === null || !Number.isFinite(start)) return null;
      var end = typeof item.end === 'number' ? item.end : parseMinutes(ev && ev.endTime);
      if (end === null || !Number.isFinite(end) || end <= start) {
        end = Math.min(1440, start + 60);
      }
      end = Math.min(1440, Math.max(end, start + 15));
      return {
        ev: ev,
        id: ev && ev.id != null ? String(ev.id) : String(idx),
        index: idx,
        start: start,
        end: end,
        duration: end - start,
      };
    }).filter(Boolean);

    normalized.sort(function (a, b) {
      return a.start - b.start
        || a.end - b.end
        || a.id.localeCompare(b.id)
        || a.index - b.index;
    });

    var laidOut = [];
    var group = [];
    var groupEnd = -1;

    function flushGroup() {
      if (!group.length) return;
      var laneEnds = [];
      group.forEach(function (entry) {
        var lane = laneEnds.findIndex(function (endMin) { return endMin <= entry.start; });
        if (lane < 0) {
          lane = laneEnds.length;
          laneEnds.push(entry.end);
        } else {
          laneEnds[lane] = entry.end;
        }
        entry.column = lane;
      });
      var totalCols = Math.max(1, laneEnds.length);
      var widthPct = 100 / totalCols;
      group.forEach(function (entry) {
        entry.columns = totalCols;
        entry.widthPct = widthPct;
        entry.leftPct = entry.column * widthPct;
        laidOut.push(entry);
      });
      group = [];
      groupEnd = -1;
    }

    normalized.forEach(function (entry) {
      if (group.length && entry.start >= groupEnd) {
        flushGroup();
      }
      group.push(entry);
      groupEnd = Math.max(groupEnd, entry.end);
    });
    flushGroup();

    return laidOut;
  }

  // ---------- Browser Runtime Integration ----------

  function escHtml(value) {
    if (typeof esc === 'function') return esc(value);
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSessionUserSafe() {
    if (typeof sessionUser !== 'undefined' && sessionUser) return sessionUser;
    if (typeof window !== 'undefined' && window.sessionUser) return window.sessionUser;
    return null;
  }

  function getFamilySafe() {
    if (typeof currentFamily !== 'undefined' && currentFamily) return currentFamily;
    if (typeof window !== 'undefined' && window.currentFamily) return window.currentFamily;
    return null;
  }

  function isKidSafe() {
    if (typeof isKidSession === 'function') return !!isKidSession();
    var u = getSessionUserSafe();
    return !!(u && u.role === 'kid');
  }

  function getManualEventsSafe() {
    if (typeof getEvents === 'function') {
      var list = getEvents();
      return Array.isArray(list) ? list : [];
    }
    if (typeof window !== 'undefined' && Array.isArray(window.__sdTestEvents)) {
      return window.__sdTestEvents;
    }
    return [];
  }

  function saveManualEventsSafe(list) {
    if (typeof saveEvents === 'function') {
      saveEvents(list);
      return;
    }
    if (typeof window !== 'undefined' && Array.isArray(window.__sdTestEvents)) {
      window.__sdTestEvents = list;
    }
  }

  function getSchoolEventsSafe() {
    var raw = typeof schoolEvents !== 'undefined' && Array.isArray(schoolEvents)
      ? schoolEvents
      : (typeof window !== 'undefined' && Array.isArray(window.schoolEvents) ? window.schoolEvents : []);
    if (typeof normalizeSchoolEvent === 'function') {
      return raw.map(function (ev) {
        return ev && ev.date ? ev : normalizeSchoolEvent(ev);
      });
    }
    return raw.map(function (ev) {
      if (ev && ev.date) return ev;
      var start = ev && ev.start ? String(ev.start) : '';
      var end = ev && ev.end ? String(ev.end) : '';
      return {
        id: 'school-' + (ev.subscriptionId || '') + '-' + (ev.uid || ''),
        uid: ev.uid,
        subscriptionId: ev.subscriptionId,
        title: ev.title || 'School event',
        date: ev.allDay ? start : start.slice(0, 10),
        time: !ev.allDay && start.length > 10 ? start.slice(11, 16) : '',
        endTime: !ev.allDay && end.length > 10 ? end.slice(11, 16) : '',
        category: ev.isDeadline ? 'other' : (ev.feedId === 'sta-hs-sport' ? 'sports' : 'school'),
        notes: ev.description || '',
        location: ev.location || '',
        kidId: ev.kidId || null,
        source: 'school',
        sourceLabel: ev.sourceLabel || ev.feedLabel || 'St Andrews Bangkok',
        readOnly: true,
        isDeadline: !!ev.isDeadline,
        feedLabel: ev.feedLabel,
        recurring: !!ev.recurring,
        isTimetable: ev.feedId === 'sta-child-timetable',
      };
    });
  }

  function getHomeworkSafe() {
    if (typeof homeworkItems !== 'undefined' && Array.isArray(homeworkItems)) return homeworkItems;
    if (typeof window !== 'undefined' && Array.isArray(window.homeworkItems)) return window.homeworkItems;
    return [];
  }

  function getGuessesSafe() {
    if (typeof calendarGuesses !== 'undefined' && Array.isArray(calendarGuesses)) return calendarGuesses;
    if (typeof window !== 'undefined' && Array.isArray(window.calendarGuesses)) return window.calendarGuesses;
    return [];
  }

  function getKidsSafe() {
    var fam = getFamilySafe();
    return (fam && Array.isArray(fam.kids)) ? fam.kids : [];
  }

  function getParentsSafe() {
    var fam = getFamilySafe();
    var user = getSessionUserSafe();
    var seen = new Set();
    var out = [];
    var raw = (fam && Array.isArray(fam.parents))
      ? fam.parents
      : ((fam && Array.isArray(fam.parentIds)) ? fam.parentIds.map(function (id) { return { id: id, name: '' }; }) : []);
    raw.forEach(function (p) {
      if (!p || !p.id || seen.has(p.id)) return;
      seen.add(p.id);
      out.push({
        id: p.id,
        name: p.name || (user && p.id === user.id ? user.name : '') || 'Parent',
      });
    });
    if (!isKidSafe() && user && user.id && !seen.has(user.id)) {
      out.unshift({ id: user.id, name: user.name || 'You' });
    }
    return out;
  }

  function kidColorSafe(kidId) {
    if (!kidId) return null;
    if (typeof kidColorFor === 'function') {
      var c = kidColorFor(kidId);
      if (c) return c;
    }
    var kid = getKidsSafe().find(function (k) { return k && k.id === kidId; });
    if (kid && /^#[0-9a-f]{6}$/i.test(kid.color || '')) return kid.color;
    return '#369dd5';
  }

  function kidNameSafe(kidId) {
    if (!kidId) return '';
    if (typeof kidNameFor === 'function') {
      var n = kidNameFor(kidId);
      if (n) return n;
    }
    var kid = getKidsSafe().find(function (k) { return k && k.id === kidId; });
    return (kid && kid.name) || 'Child';
  }

  function toastSafe(msg) {
    if (typeof toast === 'function') {
      toast(msg);
    }
  }

  function isCompactViewport() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  }

  function eventSourceAttribution(ev) {
    if (!ev) return 'Family';
    if (ev.sourceLabel) return ev.sourceLabel;
    if (ev.feedLabel) return ev.feedLabel;
    if (ev.source === 'school' || ev.sourceType === 'school' || ev.sourceType === 'school-api') return 'St Andrews Bangkok';
    if (ev.sourceType === 'device') return 'Apple Calendar';
    if (ev.source === 'trip' || ev.sourceType === 'trip') return 'Trips';
    if (ev.source === 'menu') return 'Meals';
    if (ev.sourceType === 'chat') return 'Family chat';
    return 'Family';
  }

  function isServerBackedEvent(ev) {
    return !!(ev && String(ev.id || '').indexOf('ev_') === 0
      && ev.source !== 'school'
      && ev.source !== 'trip'
      && ev.source !== 'menu'
      && !ev.isGuess);
  }

  function isEventEditable(ev) {
    if (!ev || ev.isGuess || ev.readOnly || isTimetableEntry(ev)) return false;
    if (ev.source === 'school' || ev.source === 'trip' || ev.source === 'menu') return false;
    if (!String(ev.id || '').startsWith('ev_')) return true;
    if (typeof ev.canEdit === 'boolean') return ev.canEdit;
    return !isKidSafe();
  }

  function isPickupEligible(ev, inlineOnly) {
    if (!ev || isKidSafe() || !isServerBackedEvent(ev) || isTimetableEntry(ev)) return false;
    if (ev.driverMemberId) return true;
    var text = String(ev.title || '') + ' ' + String(ev.notes || '');
    var keywordPickup = /\b(pick\s?up|drop\s?off|school\s?run|carpool)\b/i.test(text);
    if (inlineOnly) return keywordPickup || !!ev.needsDriver;
    return !!ev.kidId || keywordPickup || !!ev.needsDriver;
  }

  function resolveDriverFirstName(ev) {
    if (!ev || !ev.driverMemberId) return ev && ev.driverName ? ev.driverName : null;
    if (ev.driverName) return ev.driverName;
    var p = getParentsSafe().find(function (item) { return item.id === ev.driverMemberId; });
    if (p && p.name) return p.name.trim().split(/\s+/)[0] || p.name;
    return 'Parent';
  }

  function itemToneClass(item) {
    if (!item) return 'sd-cal-tone-family';
    if (item.isHomework) return 'sd-cal-tone-due';
    if (item.isGuess) return 'sd-cal-tone-guess';
    if (item.kidId) return 'sd-cal-tone-kid';
    return 'sd-cal-tone-family';
  }

  function itemToneStyle(item) {
    if (!item || item.isHomework || item.isGuess || !item.kidId) return '';
    var c = kidColorSafe(item.kidId);
    return c ? '--sd-kid-color:' + c + ';' : '';
  }

  function itemOwnerLabel(item) {
    if (!item) return 'Family';
    if (item.kidId) return kidNameSafe(item.kidId);
    return 'Family';
  }

  // ---------- Calendar Controller State ----------

  var state = {
    mode: 'month',
    selectedDate: todayDateKey(),
    personId: null,
    showDue: true,
    timetableOnly: false,
  };

  var modalState = null; // { kind: 'detail' | 'form' | 'delete', ... }
  var lastFocusedEl = null;
  var rootBound = false;
  var modalBound = false;
  var calendarObserver = null;

  function notifyShellState() {
    if (typeof window === 'undefined') return;
    if (window.FamSchoolDayNav && typeof window.FamSchoolDayNav.refreshAccountBar === 'function') {
      window.FamSchoolDayNav.refreshAccountBar();
    }
    try {
      window.dispatchEvent(new CustomEvent('fam:calendar-state', { detail: getState() }));
    } catch (_) {}
  }

  function getState() {
    var isKid = isKidSafe();
    var user = getSessionUserSafe();
    return {
      mode: state.mode,
      selectedDate: state.selectedDate,
      personId: isKid ? (user && user.kidId) || null : state.personId,
      showDue: state.showDue,
      timetableOnly: state.timetableOnly,
    };
  }

  function currentSources() {
    return {
      events: getManualEventsSafe().concat(getSchoolEventsSafe()),
      homework: getHomeworkSafe(),
      guesses: getGuessesSafe(),
    };
  }

  function getFilteredForRange(fromKey, toKey) {
    var user = getSessionUserSafe();
    return filterCalendarItems(currentSources(), {
      from: fromKey,
      to: toKey,
      isKid: isKidSafe(),
      sessionKidId: user && user.kidId,
      personId: state.personId,
      showDue: state.showDue,
      timetableOnly: state.timetableOnly,
    });
  }

  function getItemsForDay(dateKey) {
    var user = getSessionUserSafe();
    return filterCalendarItems(currentSources(), {
      dateKey: dateKey,
      isKid: isKidSafe(),
      sessionKidId: user && user.kidId,
      personId: state.personId,
      showDue: state.showDue,
      timetableOnly: state.timetableOnly,
    });
  }

  function periodTitleText() {
    if (state.mode !== 'week') {
      return formatUtcDate(state.selectedDate, { month: 'long', year: 'numeric' });
    }
    var start = mondayOf(state.selectedDate);
    var end = addDays(start, 6);
    var sp = parseDateKey(start);
    var ep = parseDateKey(end);
    var startLabel = formatUtcDate(start, { month: 'short', day: 'numeric' });
    if (isCompactViewport()) {
      return startLabel + ' - ' + formatUtcDate(end, { month: 'short', day: 'numeric' });
    }
    var endLabel = sp && ep && sp.month === ep.month
      ? String(ep.day)
      : formatUtcDate(end, { month: 'short', day: 'numeric' });
    return startLabel + ' - ' + endLabel + ', ' + (ep ? ep.year : '');
  }

  function renderDotsMarkup(items) {
    if (!items || !items.length) return '<span class="sd-cal-marks" aria-hidden="true"></span>';
    return '<span class="sd-cal-marks" aria-hidden="true">' + items.slice(0, 4).map(function (item) {
      var cls = itemToneClass(item);
      var style = itemToneStyle(item);
      return '<i class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '></i>';
    }).join('') + '</span>';
  }

  function renderRibbonDateButton(dateKey) {
    var today = todayDateKey();
    var p = parseDateKey(dateKey);
    var dayItems = getItemsForDay(dateKey).all;
    var isToday = dateKey === today;
    var isSelected = dateKey === state.selectedDate;
    var wday = formatUtcDate(dateKey, { weekday: 'short' });
    var longLabel = formatUtcDate(dateKey, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return '<button type="button" class="sd-cal-ribbon-date' + (isToday ? ' sd-cal-today-date' : '') + '"'
      + ' data-cal-date="' + dateKey + '"'
      + ' aria-pressed="' + String(isSelected) + '"'
      + ' aria-label="' + escHtml(longLabel) + ', ' + dayItems.length + ' items">'
      + '<small>' + escHtml(wday) + '</small>'
      + '<strong>' + (p ? p.day : '') + '</strong>'
      + renderDotsMarkup(dayItems)
      + '</button>';
  }

  function renderRibbon(weekStartKey) {
    var btns = [];
    for (var i = 0; i < 7; i += 1) {
      btns.push(renderRibbonDateButton(addDays(weekStartKey, i)));
    }
    return '<div class="sd-cal-ribbon">' + btns.join('') + '</div>';
  }

  function renderEventAgendaRow(ev, dateKey) {
    var tone = itemToneClass(ev);
    var toneStyle = itemToneStyle(ev);
    var timeHtml = ev.time && parseMinutes(ev.time) !== null
      ? '<span>' + escHtml(formatTime12(ev.time)) + '</span>' + (ev.endTime && parseMinutes(ev.endTime) !== null ? '<small>' + escHtml(formatTime12(ev.endTime)) + '</small>' : '')
      : '<span>All day</span>';

    var metaParts = [itemOwnerLabel(ev)];
    if (ev.location) metaParts.push(ev.location);
    var src = eventSourceAttribution(ev);
    if (src && src !== 'Family') metaParts.push(src);
    if (ev.isGuess) metaParts.push('Routine suggestion');

    var driverFirst = resolveDriverFirstName(ev);
    if (driverFirst) metaParts.push('Driver: ' + driverFirst);

    var user = getSessionUserSafe();
    var showPickup = isPickupEligible(ev, state.mode !== 'day');
    var claimedByMe = !!(user && ev.driverMemberId && ev.driverMemberId === user.id);

    var pickupActionHtml = '';
    if (showPickup) {
      if (!ev.driverMemberId) {
        pickupActionHtml = '<div class="sd-cal-line-actions">'
          + '<button type="button" class="sd-cal-inline-btn" data-cal-pickup="claim" data-cal-event-id="' + escHtml(ev.id) + '">I\'ll pick up</button>'
          + '</div>';
      } else if (claimedByMe) {
        pickupActionHtml = '<div class="sd-cal-line-actions">'
          + '<button type="button" class="sd-cal-inline-btn is-claimed" data-cal-pickup="release" data-cal-event-id="' + escHtml(ev.id) + '">You\'re driving · Release</button>'
          + '</div>';
      }
    }

    var occDate = ev.occurrenceDate || ev.date || dateKey;
    var actionAttr = ev.isGuess
      ? 'data-cal-guess-id="' + escHtml(ev.id) + '"'
      : 'data-cal-event-id="' + escHtml(ev.id) + '" data-cal-occ-date="' + escHtml(occDate) + '"';

    return '<div class="sd-cal-line-wrap">'
      + '<button type="button" class="sd-cal-line" ' + actionAttr + '>'
      + '<span class="sd-cal-time">' + timeHtml + '</span>'
      + '<span class="sd-cal-line-text ' + tone + '"' + (toneStyle ? ' style="' + toneStyle + '"' : '') + '>'
      + '<strong>' + escHtml(ev.title) + '</strong>'
      + '<small>' + escHtml(metaParts.filter(Boolean).join(' · ')) + '</small>'
      + '</span>'
      + '</button>'
      + pickupActionHtml
      + '</div>';
  }

  function renderHomeworkAgendaRow(hw, dateKey) {
    var metaParts = [];
    if (hw.subject) metaParts.push(hw.subject);
    if (hw.kidId) metaParts.push(kidNameSafe(hw.kidId));
    if (hw.source === 'school-api' || hw.source === 'school-portal' || hw.source === 'school') {
      metaParts.push('School');
    }

    var studyBtn = state.timetableOnly
      ? ''
      : '<div class="sd-cal-line-actions">'
        + '<button type="button" class="sd-cal-inline-btn" data-cal-study-hw="' + escHtml(hw.id) + '" data-cal-date-ctx="' + escHtml(dateKey) + '">Schedule study time</button>'
        + '</div>';

    return '<div class="sd-cal-line-wrap">'
      + '<button type="button" class="sd-cal-line" data-cal-hw-id="' + escHtml(hw.id) + '">'
      + '<span class="sd-cal-time is-due"><span>Due</span></span>'
      + '<span class="sd-cal-line-text sd-cal-tone-due">'
      + '<strong>' + escHtml(hw.title) + '</strong>'
      + '<small>' + escHtml(metaParts.join(' · ') || 'Homework deadline') + '</small>'
      + '</span>'
      + '</button>'
      + studyBtn
      + '</div>';
  }

  function renderDateDetails(dateKey, opts) {
    var compact = !!(opts && opts.compact);
    var filtered = getItemsForDay(dateKey);
    var dayEvents = filtered.events;
    var dayHw = filtered.homework;
    var longTitle = formatUtcDate(dateKey, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var shortTitle = formatUtcDate(dateKey, { month: 'short', day: 'numeric' });

    var addHeaderBtn = (!compact || state.timetableOnly)
      ? ''
      : '<button type="button" class="sd-cal-tool-btn" data-cal-action="newEvent" data-cal-arg="' + escHtml(dateKey) + '" aria-label="Add event on ' + escHtml(shortTitle) + '">+</button>';

    var eventsHtml = dayEvents.length
      ? dayEvents.map(function (ev) { return renderEventAgendaRow(ev, dateKey); }).join('')
      : '<p class="sd-cal-empty-note">' + (state.timetableOnly ? 'No classes scheduled.' : 'No events planned.') + '</p>';

    var hwHtml = dayHw.length
      ? '<h3>Homework deadlines <span class="sd-cal-hw-count">' + dayHw.length + '</span></h3>'
        + dayHw.map(function (hw) { return renderHomeworkAgendaRow(hw, dateKey); }).join('')
      : '';

    var addFooterBtn = (!compact && !state.timetableOnly)
      ? '<button type="button" class="sd-cal-wide-add" data-cal-action="newEvent" data-cal-arg="' + escHtml(dateKey) + '">+ Add event</button>'
      : '';

    return '<section class="sd-cal-date-details sd-cal-panel">'
      + '<div class="sd-cal-details-head"><h2>' + escHtml(longTitle) + '</h2>' + addHeaderBtn + '</div>'
      + eventsHtml
      + hwHtml
      + addFooterBtn
      + '</section>';
  }

  function renderMonthView() {
    var grid = monthGridRange(state.selectedDate);
    if (!grid) return '';
    var today = todayDateKey();
    var rangeItems = getFilteredForRange(grid.days[0], grid.days[grid.days.length - 1]);

    var cellsHtml = grid.days.map(function (dk, idx) {
      var p = parseDateKey(dk);
      var isOutside = dk < grid.monthStartKey || dk >= grid.nextMonthStartKey;
      var isToday = dk === today;
      var isSelected = dk === state.selectedDate;
      var isWeekend = (idx % 7) >= 5;

      var dayEvents = rangeItems.events.filter(function (ev) { return eventIntersectsRange(ev, dk, dk); });
      var dayHw = rangeItems.homework.filter(function (hw) { return hw.dueDate === dk; });
      var combined = dayEvents.concat(dayHw.map(function (hw) { return Object.assign({ isHomework: true }, hw); }));
      var moreCount = combined.length - 2;

      var pillsHtml = combined.slice(0, 2).map(function (item) {
        var tone = itemToneClass(item);
        var style = itemToneStyle(item);
        var label = item.isHomework ? 'Due · ' + item.title : item.title;
        var attrs = item.isHomework
          ? 'data-cal-hw-id="' + escHtml(item.id) + '"'
          : (item.isGuess
            ? 'data-cal-guess-id="' + escHtml(item.id) + '"'
            : 'data-cal-event-id="' + escHtml(item.id) + '" data-cal-occ-date="' + escHtml(item.occurrenceDate || item.date || dk) + '"');
        return '<button type="button" class="sd-cal-mini ' + tone + '" ' + attrs + (style ? ' style="' + style + '"' : '') + '>'
          + escHtml(label)
          + '</button>';
      }).join('');

      var longLabel = formatUtcDate(dk, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      var summary = combined.map(function (item) { return itemOwnerLabel(item) + ' ' + item.title; }).join(', ');

      return '<div class="sd-cal-month-cell'
        + (isOutside ? ' is-outside' : '')
        + (isWeekend ? ' is-weekend' : '')
        + (isToday ? ' sd-cal-today-date' : '')
        + (isSelected ? ' is-selected' : '')
        + '">'
        + '<button type="button" class="sd-cal-day-hit"'
        + ' data-cal-date="' + dk + '"'
        + ' aria-pressed="' + String(isSelected) + '"'
        + ' aria-label="' + escHtml(longLabel + ', ' + combined.length + ' items' + (summary ? '. ' + summary : '')) + '">'
        + '<strong>' + (p ? p.day : '') + '</strong>'
        + '</button>'
        + '<div class="sd-cal-cell-pills">'
        + pillsHtml
        + renderDotsMarkup(combined)
        + (moreCount > 0 ? '<span class="sd-cal-more-events">+' + moreCount + ' more</span>' : '')
        + '</div>'
        + '</div>';
    }).join('');

    return '<div class="sd-cal-month-layout">'
      + '<div class="sd-cal-month-grid sd-cal-panel" style="--sd-weeks:' + grid.weeks + '">'
      + WEEKDAYS.map(function (w) { return '<div class="sd-cal-weekday">' + w + '</div>'; }).join('')
      + cellsHtml
      + '</div>'
      + renderDateDetails(state.selectedDate, { compact: false })
      + '</div>';
  }

  function renderWeekView() {
    var weekStartKey = mondayOf(state.selectedDate);
    var weekDays = [];
    for (var i = 0; i < 7; i += 1) weekDays.push(addDays(weekStartKey, i));

    if (isCompactViewport()) {
      return '<div class="sd-cal-mobile-week">'
        + renderRibbon(weekStartKey)
        + weekDays.map(function (dk) { return renderDateDetails(dk, { compact: true }); }).join('')
        + '</div>';
    }

    var today = todayDateKey();
    var rangeItems = getFilteredForRange(weekDays[0], weekDays[6]);
    var startHour = weekAxisStartHour(rangeItems.events);
    var hours = [];
    for (var h = startHour; h < 24; h += 1) hours.push(h);

    var perDay = weekDays.map(function (dk) {
      var dayEvents = rangeItems.events.filter(function (ev) { return eventIntersectsRange(ev, dk, dk); });
      var dayHw = rangeItems.homework.filter(function (hw) { return hw.dueDate === dk; });
      var untimedEvents = dayEvents.filter(function (ev) {
        return parseMinutes(ev.time) === null || ev.date < dk;
      });
      var timedEvents = dayEvents.filter(function (ev) {
        return parseMinutes(ev.time) !== null && ev.date === dk;
      }).map(function (ev) {
        var startMin = parseMinutes(ev.time);
        var endMin = (!ev.endDate || ev.endDate === dk) ? parseMinutes(ev.endTime) : 1440;
        if (endMin === null || endMin <= startMin) endMin = Math.min(1440, startMin + 60);
        return { ev: ev, start: startMin, end: endMin };
      });
      return {
        dateKey: dk,
        untimedEvents: untimedEvents,
        homework: dayHw,
        timedLaidOut: layoutConcurrentEvents(timedEvents),
      };
    });

    var headingHtml = '<div class="sd-cal-week-heading"><span></span>'
      + weekDays.map(renderRibbonDateButton).join('')
      + '</div>';

    var untimedHtml = '<div class="sd-cal-untimed"><small class="sd-cal-untimed-label">All day<br>&amp; due</small>'
      + perDay.map(function (col) {
        var pills = col.untimedEvents.map(function (ev) {
          var tone = itemToneClass(ev);
          var style = itemToneStyle(ev);
          var attr = ev.isGuess
            ? 'data-cal-guess-id="' + escHtml(ev.id) + '"'
            : 'data-cal-event-id="' + escHtml(ev.id) + '" data-cal-occ-date="' + escHtml(ev.occurrenceDate || ev.date || col.dateKey) + '"';
          return '<button type="button" class="sd-cal-mini ' + tone + '" ' + attr + (style ? ' style="' + style + '"' : '') + '>'
            + escHtml(ev.title)
            + '</button>';
        }).concat(col.homework.map(function (hw) {
          return '<button type="button" class="sd-cal-mini sd-cal-tone-due" data-cal-hw-id="' + escHtml(hw.id) + '">'
            + escHtml('Due · ' + hw.title)
            + '</button>';
        }));
        return '<div>' + pills.join('') + '</div>';
      }).join('')
      + '</div>';

    var timeAxisHtml = '<div>'
      + hours.map(function (hr) { return '<div class="sd-cal-time-axis">' + formatAxisHour(hr) + '</div>'; }).join('')
      + '</div>';

    var columnsHtml = perDay.map(function (col) {
      var isToday = col.dateKey === today;
      var isChosen = col.dateKey === state.selectedDate;
      var longDate = formatUtcDate(col.dateKey, { weekday: 'long', month: 'long', day: 'numeric' });
      var slotsHtml = hours.map(function (hr) {
        if (state.timetableOnly) return '<div class="sd-cal-slot"></div>';
        return '<button type="button" class="sd-cal-slot" data-cal-slot-date="' + col.dateKey + '" data-cal-slot-hour="' + hr + '" aria-label="Add event on ' + escHtml(longDate) + ' at ' + formatAxisHour(hr) + '"></button>';
      }).join('');

      var blocksHtml = col.timedLaidOut.map(function (entry) {
        var ev = entry.ev;
        var tone = itemToneClass(ev);
        var style = itemToneStyle(ev);
        var y = (entry.start / 60) - startHour;
        var dur = entry.duration / 60;
        var attr = ev.isGuess
          ? 'data-cal-guess-id="' + escHtml(ev.id) + '"'
          : 'data-cal-event-id="' + escHtml(ev.id) + '" data-cal-occ-date="' + escHtml(ev.occurrenceDate || ev.date || col.dateKey) + '"';
        var posStyle = '--y:' + y + ';--dur:' + dur + ';--w:' + entry.widthPct + '%;--x:' + entry.leftPct + '%;' + style;
        return '<button type="button" class="sd-cal-block ' + tone + '" ' + attr
          + ' title="' + escHtml(ev.title + ' · ' + formatTimeRange(ev) + ' · ' + itemOwnerLabel(ev)) + '"'
          + ' style="' + posStyle + '">'
          + '<strong>' + escHtml(ev.title) + '</strong>'
          + '<span>' + escHtml(formatTime12(ev.time) + ' · ' + itemOwnerLabel(ev)) + '</span>'
          + '</button>';
      }).join('');

      return '<div class="sd-cal-hour-column' + (isToday ? ' is-today' : '') + (isChosen ? ' is-chosen' : '') + '">'
        + slotsHtml
        + blocksHtml
        + '</div>';
    }).join('');

    return '<div class="sd-cal-week-grid sd-cal-panel">'
      + headingHtml
      + untimedHtml
      + '<div class="sd-cal-time-scroll"><div class="sd-cal-hour-grid">'
      + timeAxisHtml
      + columnsHtml
      + '</div></div></div>';
  }

  function renderDayView() {
    var weekStartKey = mondayOf(state.selectedDate);
    return '<div class="sd-cal-day-layout">'
      + renderRibbon(weekStartKey)
      + renderDateDetails(state.selectedDate, { compact: false })
      + '</div>';
  }

  function renderFiltersBar() {
    var isKid = isKidSafe();
    var kids = getKidsSafe();
    var personChips = '';
    if (!isKid) {
      personChips += '<button type="button" class="sd-cal-filter-btn" data-cal-person="" aria-pressed="' + String(!state.personId) + '">Everyone</button>';
      personChips += kids.map(function (k) {
        var active = state.personId === k.id;
        var color = kidColorSafe(k.id);
        var initial = String(k.name || '?').trim().slice(0, 1).toUpperCase();
        return '<button type="button" class="sd-cal-filter-btn" data-cal-person="' + escHtml(k.id) + '" aria-pressed="' + String(active) + '">'
          + '<span class="sd-cal-kid-avatar" style="background:' + escHtml(color) + '" aria-hidden="true">' + escHtml(initial) + '</span>'
          + '<span class="sd-cal-kid-dot" style="background:' + escHtml(color) + '" aria-hidden="true"></span>'
          + '<span>' + escHtml(k.name) + '</span>'
          + '</button>';
      }).join('');
    }

    var hwBtn = state.timetableOnly
      ? ''
      : '<button type="button" class="sd-cal-filter-btn" data-cal-action="toggleDue" aria-pressed="' + String(state.showDue) + '">Homework</button>';

    var ttBtn = '<button type="button" class="sd-cal-filter-btn" data-cal-action="toggleTimetable" aria-pressed="' + String(state.timetableOnly) + '">Timetable</button>';

    return '<div class="sd-cal-filters" role="group" aria-label="Calendar filters">'
      + personChips
      + '<span class="sd-cal-filters-gap"></span>'
      + hwBtn
      + ttBtn
      + '</div>';
  }

  function renderCalendarMarkup() {
    var modes = [
      { id: 'month', label: 'Month' },
      { id: 'week', label: 'Week' },
      { id: 'day', label: 'Day' },
    ];
    var notice = state.timetableOnly
      ? '<div class="sd-cal-timetable-notice" role="status"><span>Showing class timetable (read-only). Add and edit controls are paused.</span><button type="button" class="sd-cal-inline-btn" data-cal-action="toggleTimetable">Back to calendar</button></div>'
      : '';

    var body = state.mode === 'month'
      ? renderMonthView()
      : (state.mode === 'week' ? renderWeekView() : renderDayView());

    return '<div class="sd-cal-top">'
      + '<div class="sd-cal-heading">'
      + '<h1 aria-live="polite">' + escHtml(periodTitleText()) + '</h1>'
      + '<div class="sd-cal-period" role="group" aria-label="Calendar period">'
      + '<button type="button" data-cal-action="jump" data-cal-arg="-1" aria-label="Previous ' + state.mode + '">&#8249;</button>'
      + '<button type="button" data-cal-action="jump" data-cal-arg="0">Today</button>'
      + '<button type="button" data-cal-action="jump" data-cal-arg="1" aria-label="Next ' + state.mode + '">&#8250;</button>'
      + '</div>'
      + '</div>'
      + '<div class="sd-cal-modes" role="group" aria-label="Calendar view">'
      + modes.map(function (m) {
        return '<button type="button" data-cal-mode="' + m.id + '" aria-pressed="' + String(state.mode === m.id) + '">' + m.label + '</button>';
      }).join('')
      + '</div>'
      + '</div>'
      + renderFiltersBar()
      + notice
      + body;
  }

  function ensureRootContainer() {
    if (typeof document === 'undefined') return null;
    var tab = document.getElementById('tab-calendar');
    if (!tab) return null;
    tab.classList.add('sd-cal-active');
    var rootEl = document.getElementById('sd-calendar-root');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'sd-calendar-root';
      rootEl.className = 'sd-cal-root';
      tab.appendChild(rootEl);
    }
    bindRootEvents(rootEl);
    return rootEl;
  }

  function ensureModalHost() {
    if (typeof document === 'undefined') return null;
    var host = document.getElementById('sd-cal-modal-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'sd-cal-modal-host';
      host.className = 'sd-cal-modal-host';
      document.body.appendChild(host);
    }
    bindModalEvents(host);
    return host;
  }

  function positionWeekScroll(rootEl) {
    if (state.mode !== 'week' || !rootEl) return;
    var scroller = rootEl.querySelector('.sd-cal-time-scroll');
    if (!scroller) return;
    var target = scroller.querySelector('.sd-cal-hour-column.is-chosen .sd-cal-block')
      || scroller.querySelector('.sd-cal-hour-column.is-today .sd-cal-block')
      || scroller.querySelector('.sd-cal-block');
    if (target) {
      scroller.scrollTop = Math.max(0, target.offsetTop - 72);
    } else {
      scroller.scrollTop = 0;
    }
  }

  function render(opts) {
    var rootEl = ensureRootContainer();
    if (!rootEl) return;
    var preserveScroll = opts && opts.preserveScroll;
    var focusSelector = opts && opts.focusSelector;
    var prevScrollTop = 0;
    if (preserveScroll) {
      var prevScroller = rootEl.querySelector('.sd-cal-time-scroll');
      if (prevScroller) prevScrollTop = prevScroller.scrollTop;
    }
    rootEl.innerHTML = renderCalendarMarkup();
    if (preserveScroll) {
      var nextScroller = rootEl.querySelector('.sd-cal-time-scroll');
      if (nextScroller) nextScroller.scrollTop = prevScrollTop;
    } else {
      positionWeekScroll(rootEl);
    }
    if (focusSelector) {
      var focusTarget = rootEl.querySelector(focusSelector);
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus({ preventScroll: true });
      }
    }
    notifyShellState();
  }

  // ---------- Event Lookup & Mutations ----------

  function findCalendarEvent(id, occDate) {
    if (!id) return null;
    var all = currentSources();
    var targetId = String(id);
    var found = all.events.find(function (ev) {
      if (!ev || String(ev.id) !== targetId) return false;
      if (occDate && (ev.occurrenceDate || ev.date) !== occDate) return false;
      return true;
    });
    if (!found) {
      found = all.events.find(function (ev) { return ev && String(ev.id) === targetId; }) || null;
    }
    if (!found && all.guesses.length) {
      found = all.guesses.find(function (g) { return g && String(g.id) === targetId; }) || null;
      if (found) found = Object.assign({ isGuess: true }, found);
    }
    return found;
  }

  function updateLocalEventRecord(evObj) {
    if (!evObj || !evObj.id) return;
    var list = getManualEventsSafe();
    var idx = list.findIndex(function (item) { return item && item.id === evObj.id; });
    if (idx >= 0) {
      var next = list.map(function (item) {
        return item && item.id === evObj.id ? Object.assign({}, item, evObj) : item;
      });
      saveManualEventsSafe(next);
    } else {
      saveManualEventsSafe(list.concat([evObj]));
    }
  }

  async function apiPostJson(url, body) {
    var res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    var data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      var err = new Error((data && data.error) || ('Request failed (' + res.status + ')'));
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  function refreshOtherSurfaces() {
    if (typeof renderTodayScreen === 'function') renderTodayScreen();
    if (typeof window !== 'undefined' && window.FamSchoolDayToday && typeof window.FamSchoolDayToday.render === 'function') {
      window.FamSchoolDayToday.render();
    }
    if (typeof scheduleReminders === 'function') scheduleReminders();
  }

  async function handlePickupAction(eventId, action) {
    if (isKidSafe()) return;
    var ev = findCalendarEvent(eventId);
    var targetId = (ev && ev.seriesId) || eventId;
    try {
      var data;
      if (typeof window !== 'undefined' && window.auth && typeof window.auth.claimCalendarPickup === 'function') {
        data = await window.auth.claimCalendarPickup(targetId, action);
      } else {
        data = await apiPostJson('/api/calendar/events/' + encodeURIComponent(targetId) + '/pickup', { action: action });
      }
      if (data && data.event) {
        updateLocalEventRecord(data.event);
        if (modalState && modalState.kind === 'detail' && (modalState.eventId === eventId || modalState.eventId === targetId)) {
          modalState.event = data.event;
          renderModal();
        }
      }
      render({ preserveScroll: true });
      refreshOtherSurfaces();
      if (typeof window !== 'undefined' && window.FamChat && typeof window.FamChat.refresh === 'function') {
        window.FamChat.refresh();
      } else if (typeof loadChatMessages === 'function') {
        loadChatMessages();
      }
      toastSafe(action === 'claim' ? 'Pickup claimed' : 'Pickup released');
    } catch (err) {
      if (err && err.status === 409 && err.body && err.body.event) {
        updateLocalEventRecord(err.body.event);
        if (modalState && modalState.kind === 'detail' && (modalState.eventId === eventId || modalState.eventId === targetId)) {
          modalState.event = err.body.event;
          renderModal();
        }
        render({ preserveScroll: true });
      }
      toastSafe((err && err.message) || 'Could not update pickup');
    }
  }

  async function handleShareInChat(ev) {
    if (!ev) return;
    var whenText = formatUtcDate(ev.date, { weekday: 'short', month: 'short', day: 'numeric' });
    var timeText = ev.time && parseMinutes(ev.time) !== null ? ' at ' + formatTime12(ev.time) : '';
    var locText = ev.location ? ' (' + ev.location + ')' : '';
    var text = ev.title + ' - ' + whenText + timeText + locText;
    var payload = isServerBackedEvent(ev)
      ? { text: text, card: { type: 'event', id: ev.seriesId || ev.id, title: ev.title } }
      : { text: text };

    try {
      await apiPostJson('/api/chat/messages', payload);
      closeModal();
      toastSafe('Shared in family chat');
      if (typeof window !== 'undefined') {
        if (window.FamChat && typeof window.FamChat.openRoom === 'function') {
          window.FamChat.openRoom('family');
        } else if (typeof switchChatRoom === 'function') {
          switchChatRoom('family');
        }
        if (window.FamSchoolDayNav && typeof window.FamSchoolDayNav.switchTab === 'function') {
          window.FamSchoolDayNav.switchTab('chat');
        } else if (typeof switchNavTab === 'function') {
          switchNavTab('today');
        }
        if (window.FamChat && typeof window.FamChat.refresh === 'function') {
          window.FamChat.refresh();
        } else if (typeof loadChatMessages === 'function') {
          loadChatMessages();
        }
      }
    } catch (err) {
      toastSafe((err && err.message) || 'Could not share in family chat');
    }
  }

  function openHomeworkFromCalendar(hwId) {
    if (typeof window === 'undefined') return;
    if (window.FamSchoolDayNav && typeof window.FamSchoolDayNav.switchTab === 'function') {
      window.FamSchoolDayNav.switchTab('homework');
    } else if (typeof switchNavTab === 'function') {
      switchNavTab('homework');
    }
    if (window.FamSchoolDayHomework && typeof window.FamSchoolDayHomework.openDetail === 'function') {
      window.FamSchoolDayHomework.openDetail(hwId);
    } else if (window.FamHomework && typeof window.FamHomework.openDetail === 'function') {
      window.FamHomework.openDetail(hwId);
    } else if (typeof openHomeworkDetail === 'function') {
      openHomeworkDetail(hwId);
    }
  }

  function scheduleStudyForHomework(hwId, fallbackDate) {
    var hw = getHomeworkSafe().find(function (item) { return item && item.id === hwId; });
    if (!hw) return;
    var mins = Number(hw.effortMin) > 0 ? Math.min(180, Number(hw.effortMin)) : 45;
    openCreateFromChat({
      title: 'Study: ' + hw.title,
      date: fallbackDate || state.selectedDate || todayDateKey(),
      time: '16:30',
      durationMin: mins,
      kidId: hw.kidId || null,
      category: 'school',
      notes: hw.subject ? 'Subject: ' + hw.subject : '',
    });
  }

  // ---------- Modals (Detail, Add/Edit Form, Delete Confirm) ----------

  function closeModal() {
    modalState = null;
    var host = typeof document !== 'undefined' ? document.getElementById('sd-cal-modal-host') : null;
    if (host) host.innerHTML = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      try { lastFocusedEl.focus({ preventScroll: true }); } catch (_) {}
    }
    lastFocusedEl = null;
  }

  function openDetailModal(ev) {
    if (!ev) return;
    if (ev.isGuess && typeof openGuessDialog === 'function') {
      openGuessDialog(ev.id);
      return;
    }
    if (typeof document !== 'undefined') lastFocusedEl = document.activeElement;
    modalState = {
      kind: 'detail',
      eventId: ev.id,
      occDate: ev.occurrenceDate || ev.date,
      event: ev,
    };
    renderModal();
  }

  function openFormModal(draft) {
    if (typeof document !== 'undefined') lastFocusedEl = document.activeElement;
    var d = draft || {};
    var isEdit = !!d.editingEvent;
    var ev = d.editingEvent || null;
    var startDate = (ev && ev.date) || d.date || state.selectedDate || todayDateKey();
    var allDay = ev ? (!ev.time || parseMinutes(ev.time) === null) : (d.allDay !== undefined ? !!d.allDay : false);
    var startTime = ev ? (ev.time || '09:00') : (d.time || '');
    var endTime = ev ? (ev.endTime || '') : (d.endTime || '');

    if (!allDay && startTime && parseMinutes(startTime) !== null && (!endTime || parseMinutes(endTime) === null)) {
      var dur = Number(d.durationMin) > 0 ? Number(d.durationMin) : 60;
      endTime = minutesToFieldTime(Math.min(1439, parseMinutes(startTime) + dur));
    }

    var user = getSessionUserSafe();
    var defaultAudience = isKidSafe()
      ? (ev && ev.kidId === (user && user.kidId) ? ev.kidId : (d.kidId === (user && user.kidId) ? d.kidId : 'family'))
      : ((ev && ev.kidId) || d.kidId || state.personId || 'family');

    modalState = {
      kind: 'form',
      editingEvent: ev,
      sourceType: d.sourceType || (d.sourceMessageId ? 'chat' : null),
      sourceId: d.sourceId || d.sourceMessageId || null,
      error: '',
      values: {
        title: (ev && ev.title) || d.title || '',
        date: startDate,
        endDate: (ev && ev.endDate) || d.endDate || '',
        allDay: allDay,
        time: allDay ? '09:00' : (startTime || '09:00'),
        endTime: allDay ? '10:00' : (endTime || '10:00'),
        location: (ev && ev.location) || d.location || '',
        audience: defaultAudience || 'family',
        driverMemberId: (ev && ev.driverMemberId) || d.driverMemberId || '',
        category: (ev && ev.category) || d.category || (d.sourceMessageId ? 'other' : 'school'),
        repeat: (ev && (ev.repeat || (ev.recurring ? 'weekly' : 'none'))) || d.repeat || 'none',
        repeatUntil: (ev && ev.repeatUntil) || d.repeatUntil || '',
        notes: (ev && ev.notes) || d.notes || '',
      },
    };
    renderModal();
  }

  function openDeleteConfirmModal(ev) {
    if (!ev || !isEventEditable(ev)) return;
    if (typeof document !== 'undefined') lastFocusedEl = document.activeElement;
    modalState = { kind: 'delete', event: ev };
    renderModal();
  }

  function renderDetailModalHtml(ev) {
    var dateText = formatUtcDate(ev.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    if (ev.endDate && ev.endDate !== ev.date) {
      dateText += ' to ' + formatUtcDate(ev.endDate, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
    var timeText = formatTimeRange(ev);
    var ownerText = ev.kidId ? kidNameSafe(ev.kidId) : 'Whole family';
    var srcText = eventSourceAttribution(ev);
    var driverFirst = resolveDriverFirstName(ev);
    var user = getSessionUserSafe();
    var claimedByMe = !!(user && ev.driverMemberId && ev.driverMemberId === user.id);

    var repeatText = '';
    if (ev.recurring || (ev.repeat && ev.repeat !== 'none')) {
      var repMap = { daily: 'Daily', weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly' };
      repeatText = repMap[ev.repeat] || 'Repeating';
      if (ev.repeatUntil) repeatText += ' until ' + formatUtcDate(ev.repeatUntil, { month: 'short', day: 'numeric', year: 'numeric' });
    }

    var rows = [
      '<div class="sd-cal-detail-row"><span>When</span><strong>' + escHtml(dateText + ' · ' + timeText) + '</strong></div>',
      '<div class="sd-cal-detail-row"><span>For</span><strong>' + escHtml(ownerText) + '</strong></div>',
    ];
    if (ev.location) {
      rows.push('<div class="sd-cal-detail-row"><span>Location</span><strong>' + escHtml(ev.location) + '</strong></div>');
    }
    rows.push('<div class="sd-cal-detail-row"><span>Source</span><strong>' + escHtml(srcText) + '</strong></div>');
    if (repeatText) {
      rows.push('<div class="sd-cal-detail-row"><span>Repeats</span><strong>' + escHtml(repeatText) + '</strong></div>');
    }
    if (driverFirst) {
      rows.push('<div class="sd-cal-detail-row"><span>Driver</span><strong>' + escHtml(driverFirst + (claimedByMe ? ' (You)' : '')) + '</strong></div>');
    }

    var pickupBtn = '';
    if (isPickupEligible(ev, false)) {
      if (!ev.driverMemberId) {
        pickupBtn = '<button type="button" class="sd-cal-btn sd-cal-btn-soft" data-cal-modal-pickup="claim">I\'ll pick up</button>';
      } else if (claimedByMe) {
        pickupBtn = '<button type="button" class="sd-cal-btn sd-cal-btn-outline" data-cal-modal-pickup="release">Release pickup</button>';
      }
    }

    var editable = isEventEditable(ev);
    var canShare = !isTimetableEntry(ev) && !ev.isGuess;

    var actionsHtml = [
      pickupBtn,
      editable ? '<button type="button" class="sd-cal-btn sd-cal-btn-outline" data-cal-modal-action="edit">Edit event</button>' : '',
      canShare ? '<button type="button" class="sd-cal-btn sd-cal-btn-fill" data-cal-modal-action="share">Share in family chat</button>' : '',
      editable ? '<button type="button" class="sd-cal-btn sd-cal-btn-link-danger" data-cal-modal-action="delete">Delete event</button>' : '',
    ].filter(Boolean).join('');

    return '<div class="sd-cal-backdrop" data-cal-modal-backdrop="1">'
      + '<div class="sd-cal-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-cal-modal-title">'
      + '<div class="sd-cal-dialog-head">'
      + '<h2 id="sd-cal-modal-title">' + escHtml(ev.title) + '</h2>'
      + '<button type="button" class="sd-cal-close-btn" data-cal-modal-action="close" aria-label="Close">&times;</button>'
      + '</div>'
      + '<div class="sd-cal-detail-rows">' + rows.join('') + '</div>'
      + (ev.notes ? '<p class="sd-cal-detail-notes">' + escHtml(ev.notes) + '</p>' : '')
      + '<div class="sd-cal-modal-actions">' + actionsHtml + '</div>'
      + '</div></div>';
  }

  function renderFormModalHtml() {
    var v = modalState.values;
    var ev = modalState.editingEvent;
    var isEdit = !!ev;
    var isRecurringEdit = isEdit && !!(ev.recurring || (ev.repeat && ev.repeat !== 'none'));
    var isKid = isKidSafe();
    var user = getSessionUserSafe();
    var kids = isKid
      ? getKidsSafe().filter(function (k) { return user && k.id === user.kidId; })
      : getKidsSafe();

    var audienceOptions = '<option value="family"' + (v.audience === 'family' ? ' selected' : '') + '>Whole family</option>'
      + kids.map(function (k) {
        return '<option value="' + escHtml(k.id) + '"' + (v.audience === k.id ? ' selected' : '') + '>' + escHtml(k.name) + '</option>';
      }).join('');

    var driverField = '';
    if (!isKid) {
      var parents = getParentsSafe();
      driverField = '<label class="sd-cal-field">Driver'
        + '<select name="driverMemberId">'
        + '<option value="">Nobody assigned</option>'
        + parents.map(function (p) {
          var first = String(p.name || 'Parent').trim().split(/\s+/)[0] || 'Parent';
          return '<option value="' + escHtml(p.id) + '"' + (v.driverMemberId === p.id ? ' selected' : '') + '>' + escHtml(first) + '</option>';
        }).join('')
        + '</select></label>';
    }

    var categoryOptions = CATEGORY_OPTIONS.map(function (c) {
      return '<option value="' + c.value + '"' + (v.category === c.value ? ' selected' : '') + '>' + c.label + '</option>';
    }).join('');

    var repeatOptions = REPEAT_OPTIONS.map(function (r) {
      return '<option value="' + r.value + '"' + (v.repeat === r.value ? ' selected' : '') + '>' + r.label + '</option>';
    }).join('');

    var recurringNotice = isRecurringEdit
      ? '<div class="sd-cal-form-notice" role="note">This is a repeating event. Changes apply to the whole series.</div>'
      : '';

    return '<div class="sd-cal-backdrop" data-cal-modal-backdrop="1">'
      + '<div class="sd-cal-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-cal-modal-title">'
      + '<div class="sd-cal-dialog-head">'
      + '<h2 id="sd-cal-modal-title">' + (isEdit ? 'Edit event' : 'Add event') + '</h2>'
      + '<button type="button" class="sd-cal-close-btn" data-cal-modal-action="close" aria-label="Close">&times;</button>'
      + '</div>'
      + '<form id="sd-cal-event-form" class="sd-cal-form" novalidate>'
      + recurringNotice
      + '<label class="sd-cal-field">Title<input type="text" name="title" required maxlength="200" placeholder="What is happening?" value="' + escHtml(v.title) + '"></label>'
      + '<div class="sd-cal-form-row">'
      + '<label class="sd-cal-field">Date<input type="date" name="date" required min="1900-01-01" max="2100-12-31" value="' + escHtml(v.date) + '"></label>'
      + '<label class="sd-cal-field">End date (optional)<input type="date" name="endDate" min="' + escHtml(v.date) + '" max="2100-12-31" value="' + escHtml(v.endDate) + '"></label>'
      + '</div>'
      + '<label class="sd-cal-check-row"><input type="checkbox" name="allDay"' + (v.allDay ? ' checked' : '') + '>All day</label>'
      + '<div class="sd-cal-form-row" id="sd-cal-time-fields"' + (v.allDay ? ' hidden' : '') + '>'
      + '<label class="sd-cal-field">Starts<input type="time" name="time" value="' + escHtml(v.time) + '"' + (v.allDay ? ' disabled' : ' required') + '></label>'
      + '<label class="sd-cal-field">Ends<input type="time" name="endTime" value="' + escHtml(v.endTime) + '"' + (v.allDay ? ' disabled' : '') + '></label>'
      + '</div>'
      + '<label class="sd-cal-field">Location<input type="text" name="location" maxlength="120" placeholder="Optional place or address" value="' + escHtml(v.location) + '"></label>'
      + '<div class="sd-cal-form-row">'
      + '<label class="sd-cal-field">For<select name="audience">' + audienceOptions + '</select></label>'
      + '<label class="sd-cal-field">Category<select name="category">' + categoryOptions + '</select></label>'
      + '</div>'
      + driverField
      + '<div class="sd-cal-form-row">'
      + '<label class="sd-cal-field">Repeats<select name="repeat">' + repeatOptions + '</select></label>'
      + '<label class="sd-cal-field" id="sd-cal-repeat-until-wrap"' + (v.repeat === 'none' ? ' hidden' : '') + '>Repeat until<input type="date" name="repeatUntil" min="' + escHtml(v.date) + '" max="2100-12-31" value="' + escHtml(v.repeatUntil) + '"></label>'
      + '</div>'
      + '<label class="sd-cal-field">Notes<textarea name="notes" maxlength="1000" placeholder="Optional details">' + escHtml(v.notes) + '</textarea></label>'
      + (modalState.error ? '<p class="sd-cal-form-error" role="alert">' + escHtml(modalState.error) + '</p>' : '')
      + '<button type="submit" class="sd-cal-btn sd-cal-btn-fill">' + (isEdit ? 'Save changes' : 'Add to calendar') + '</button>'
      + '</form>'
      + '</div></div>';
  }

  function renderDeleteModalHtml(ev) {
    var isRecurring = !!(ev.recurring || (ev.repeat && ev.repeat !== 'none'));
    var copy = isRecurring
      ? '"' + ev.title + '" is a repeating event. Deleting it removes the entire series from your family calendar.'
      : '"' + ev.title + '" will be removed from your family calendar.';
    return '<div class="sd-cal-backdrop" data-cal-modal-backdrop="1">'
      + '<div class="sd-cal-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-cal-modal-title">'
      + '<div class="sd-cal-dialog-head">'
      + '<h2 id="sd-cal-modal-title">Delete event?</h2>'
      + '<button type="button" class="sd-cal-close-btn" data-cal-modal-action="close" aria-label="Close">&times;</button>'
      + '</div>'
      + '<p class="sd-cal-detail-meta">' + escHtml(copy) + '</p>'
      + '<div class="sd-cal-modal-actions">'
      + '<button type="button" class="sd-cal-btn sd-cal-btn-danger" data-cal-modal-action="confirmDelete">Delete event</button>'
      + '<button type="button" class="sd-cal-btn sd-cal-btn-link" data-cal-modal-action="close">Cancel</button>'
      + '</div>'
      + '</div></div>';
  }

  function renderModal() {
    var host = ensureModalHost();
    if (!host || !modalState) return;
    if (modalState.kind === 'detail') host.innerHTML = renderDetailModalHtml(modalState.event);
    else if (modalState.kind === 'form') host.innerHTML = renderFormModalHtml();
    else if (modalState.kind === 'delete') host.innerHTML = renderDeleteModalHtml(modalState.event);

    var firstFocus = host.querySelector('input:not([disabled]):not([hidden]), select, button');
    if (firstFocus && typeof firstFocus.focus === 'function') {
      firstFocus.focus({ preventScroll: true });
    }
  }

  function syncFormDomState(form) {
    if (!form) return;
    var allDay = !!form.elements.allDay.checked;
    var timeWrap = form.querySelector('#sd-cal-time-fields');
    if (timeWrap) timeWrap.hidden = allDay;
    form.elements.time.disabled = allDay;
    form.elements.endTime.disabled = allDay;
    form.elements.time.required = !allDay;

    var repeatVal = form.elements.repeat.value;
    var untilWrap = form.querySelector('#sd-cal-repeat-until-wrap');
    if (untilWrap) untilWrap.hidden = repeatVal === 'none';

    var dateVal = form.elements.date.value;
    if (dateVal) {
      form.elements.endDate.min = dateVal;
      form.elements.repeatUntil.min = dateVal;
    }
  }

  function validateFormValues(form) {
    var title = String(form.elements.title.value || '').trim();
    if (!title) return { error: 'Give the event a title.', field: form.elements.title };
    var date = String(form.elements.date.value || '').trim();
    if (!parseDateKey(date)) return { error: 'Pick a valid date.', field: form.elements.date };

    var endDate = String(form.elements.endDate.value || '').trim();
    if (endDate) {
      if (!parseDateKey(endDate)) return { error: 'Pick a valid end date.', field: form.elements.endDate };
      if (endDate < date) return { error: "End date can't be before the start date.", field: form.elements.endDate };
    }

    var allDay = !!form.elements.allDay.checked;
    var time = '';
    var endTime = '';
    if (!allDay) {
      time = String(form.elements.time.value || '').trim();
      if (parseMinutes(time) === null) return { error: 'Pick a valid start time.', field: form.elements.time };
      endTime = String(form.elements.endTime.value || '').trim();
      if (endTime) {
        var sm = parseMinutes(time);
        var em = parseMinutes(endTime);
        if (em === null || em <= sm) {
          return { error: 'Choose an end time after the start time.', field: form.elements.endTime };
        }
      }
    }

    var repeat = String(form.elements.repeat.value || 'none');
    var repeatUntil = String(form.elements.repeatUntil.value || '').trim();
    if (repeat !== 'none' && repeatUntil && repeatUntil < date) {
      return { error: "Repeat until date can't be before the start date.", field: form.elements.repeatUntil };
    }

    var audience = String(form.elements.audience.value || 'family');
    var kidId = audience === 'family' ? null : audience;
    if (isKidSafe()) {
      var user = getSessionUserSafe();
      kidId = (user && kidId === user.kidId) ? kidId : null;
    }

    var payload = {
      title: title.slice(0, 200),
      date: date,
      endDate: endDate && endDate !== date ? endDate : null,
      time: allDay ? '' : time,
      endTime: allDay ? '' : endTime,
      location: String(form.elements.location.value || '').trim().slice(0, 120) || null,
      kidId: kidId,
      category: String(form.elements.category.value || 'other'),
      repeat: repeat,
      repeatUntil: repeat !== 'none' && repeatUntil ? repeatUntil : null,
      notes: String(form.elements.notes.value || '').trim().slice(0, 1000),
    };

    if (!isKidSafe() && form.elements.driverMemberId) {
      payload.driverMemberId = form.elements.driverMemberId.value || null;
    }
    if (modalState && modalState.sourceType && modalState.sourceId) {
      payload.sourceType = modalState.sourceType;
      payload.sourceId = modalState.sourceId;
    }
    return { payload: payload };
  }

  async function submitEventForm(form) {
    if (!modalState || modalState.kind !== 'form') return;
    var checked = validateFormValues(form);
    if (checked.error) {
      var errEl = form.querySelector('.sd-cal-form-error');
      if (!errEl) {
        errEl = document.createElement('p');
        errEl.className = 'sd-cal-form-error';
        errEl.setAttribute('role', 'alert');
        form.insertBefore(errEl, form.querySelector('button[type="submit"]'));
      }
      errEl.textContent = checked.error;
      if (checked.field && typeof checked.field.focus === 'function') checked.field.focus();
      return;
    }

    var payload = checked.payload;
    var editing = modalState.editingEvent;
    var submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      if (editing) {
        var editId = editing.seriesId || editing.id;
        var updated;
        if (!String(editId || '').startsWith('ev_')) {
          updated = Object.assign({}, editing, payload);
        } else if (typeof window !== 'undefined' && window.auth && typeof window.auth.updateCalendarEvent === 'function') {
          updated = (await window.auth.updateCalendarEvent(editId, payload)).event;
        } else {
          var patchRes = await fetch('/api/calendar/events/' + encodeURIComponent(editId), {
            method: 'PATCH',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          var patchData = await patchRes.json().catch(function () { return {}; });
          if (!patchRes.ok) throw Object.assign(new Error(patchData.error || 'Could not update event.'), { status: patchRes.status });
          updated = patchData.event;
        }
        updateLocalEventRecord(updated);
        state.selectedDate = payload.date;
        if (!isKidSafe() && state.personId && payload.kidId && state.personId !== payload.kidId) {
          state.personId = null;
        }
        closeModal();
        render();
        refreshOtherSurfaces();
        toastSafe('Changes saved');
        return;
      }

      var createdEv;
      var alreadyExisted = false;
      try {
        if (typeof window !== 'undefined' && window.auth && typeof window.auth.addCalendarEvent === 'function') {
          var addRes = await window.auth.addCalendarEvent(payload);
          createdEv = addRes.event;
          alreadyExisted = !!addRes.existing;
        } else {
          var postData = await apiPostJson('/api/calendar/events', payload);
          createdEv = postData.event;
          alreadyExisted = !!postData.existing;
        }
      } catch (err) {
        if (payload.sourceType === 'chat' || (err && err.status)) throw err;
        var localId = typeof uid === 'function' ? uid() : ('local_' + Date.now().toString(36));
        createdEv = Object.assign({ id: localId }, payload);
        toastSafe('Saved on this device. Will sync when back online.');
      }

      updateLocalEventRecord(createdEv);
      state.selectedDate = payload.date;
      if (!isKidSafe() && state.personId && payload.kidId && state.personId !== payload.kidId) {
        state.personId = null;
      }
      closeModal();
      render();
      refreshOtherSurfaces();
      if (alreadyExisted) toastSafe('That message is already on the calendar.');
      else if (String(createdEv.id || '').startsWith('ev_')) toastSafe('Added to calendar');
    } catch (err) {
      if (submitBtn) submitBtn.disabled = false;
      var errNode = form.querySelector('.sd-cal-form-error');
      if (!errNode) {
        errNode = document.createElement('p');
        errNode.className = 'sd-cal-form-error';
        errNode.setAttribute('role', 'alert');
        form.insertBefore(errNode, form.querySelector('button[type="submit"]'));
      }
      errNode.textContent = (err && err.message) || 'Could not save event.';
    }
  }

  async function confirmDeleteCurrentEvent() {
    if (!modalState || modalState.kind !== 'delete' || !modalState.event) return;
    var ev = modalState.event;
    var delId = ev.seriesId || ev.id;
    try {
      if (String(delId || '').startsWith('ev_')) {
        if (typeof window !== 'undefined' && window.auth && typeof window.auth.deleteCalendarEvent === 'function') {
          await window.auth.deleteCalendarEvent(delId);
        } else {
          var res = await fetch('/api/calendar/events/' + encodeURIComponent(delId), {
            method: 'DELETE',
            credentials: 'same-origin',
          });
          if (!res.ok) {
            var body = await res.json().catch(function () { return {}; });
            throw new Error(body.error || 'Could not delete event.');
          }
        }
      }
      saveManualEventsSafe(getManualEventsSafe().filter(function (item) { return item && item.id !== delId && item.id !== ev.id; }));
      closeModal();
      render({ preserveScroll: true });
      refreshOtherSurfaces();
      toastSafe('Event removed');
    } catch (err) {
      toastSafe((err && err.message) || 'Could not delete that event.');
    }
  }

  // ---------- Event Delegation ----------

  function bindRootEvents(rootEl) {
    if (rootBound || !rootEl) return;
    rootBound = true;

    rootEl.addEventListener('click', function (event) {
      var pickupBtn = event.target.closest('[data-cal-pickup]');
      if (pickupBtn) {
        event.stopPropagation();
        handlePickupAction(pickupBtn.dataset.calEventId, pickupBtn.dataset.calPickup);
        return;
      }

      var studyBtn = event.target.closest('[data-cal-study-hw]');
      if (studyBtn) {
        event.stopPropagation();
        scheduleStudyForHomework(studyBtn.dataset.calStudyHw, studyBtn.dataset.calDateCtx);
        return;
      }

      var hwBtn = event.target.closest('[data-cal-hw-id]');
      if (hwBtn) {
        event.stopPropagation();
        openHomeworkFromCalendar(hwBtn.dataset.calHwId);
        return;
      }

      var guessBtn = event.target.closest('[data-cal-guess-id]');
      if (guessBtn) {
        event.stopPropagation();
        if (typeof openGuessDialog === 'function') openGuessDialog(guessBtn.dataset.calGuessId);
        return;
      }

      var evBtn = event.target.closest('[data-cal-event-id]');
      if (evBtn) {
        event.stopPropagation();
        var evObj = findCalendarEvent(evBtn.dataset.calEventId, evBtn.dataset.calOccDate);
        if (evObj) openDetailModal(evObj);
        return;
      }

      var slotBtn = event.target.closest('[data-cal-slot-date]');
      if (slotBtn && !state.timetableOnly) {
        var hour = Number(slotBtn.dataset.calSlotHour);
        var startStr = pad2(hour) + ':00';
        var endStr = hour >= 23 ? '23:59' : pad2(hour + 1) + ':00';
        openFormModal({ date: slotBtn.dataset.calSlotDate, time: startStr, endTime: endStr });
        return;
      }

      var dateBtn = event.target.closest('[data-cal-date]');
      if (dateBtn) {
        var dk = dateBtn.dataset.calDate;
        if (!parseDateKey(dk)) return;
        if (state.mode === 'week' || (state.mode === 'month' && state.selectedDate === dk)) {
          state.mode = 'day';
        }
        state.selectedDate = dk;
        render({ focusSelector: '[data-cal-date="' + dk + '"]' });
        if (isCompactViewport() && state.mode === 'month') {
          var detailsEl = rootEl.querySelector('.sd-cal-date-details');
          if (detailsEl && typeof detailsEl.scrollIntoView === 'function') {
            detailsEl.scrollIntoView({ block: 'nearest' });
          }
        }
        return;
      }

      var modeBtn = event.target.closest('[data-cal-mode]');
      if (modeBtn) {
        state.mode = modeBtn.dataset.calMode;
        render({ focusSelector: '[data-cal-mode="' + state.mode + '"]' });
        return;
      }

      var personBtn = event.target.closest('[data-cal-person]');
      if (personBtn && !isKidSafe()) {
        state.personId = personBtn.dataset.calPerson || null;
        render({ focusSelector: '[data-cal-person="' + (state.personId || '') + '"]', preserveScroll: true });
        return;
      }

      var actionBtn = event.target.closest('[data-cal-action]');
      if (!actionBtn) return;
      var act = actionBtn.dataset.calAction;
      var arg = actionBtn.dataset.calArg;
      if (act === 'jump') {
        var delta = Number(arg);
        if (!delta) {
          state.selectedDate = todayDateKey();
        } else if (state.mode === 'month') {
          state.selectedDate = shiftMonth(state.selectedDate, delta);
        } else if (state.mode === 'week') {
          state.selectedDate = addDays(state.selectedDate, delta * 7);
        } else {
          state.selectedDate = addDays(state.selectedDate, delta);
        }
        render({ focusSelector: '[data-cal-action="jump"][data-cal-arg="' + arg + '"]' });
      } else if (act === 'toggleDue') {
        state.showDue = !state.showDue;
        render({ focusSelector: '[data-cal-action="toggleDue"]', preserveScroll: true });
      } else if (act === 'toggleTimetable') {
        state.timetableOnly = !state.timetableOnly;
        render({ focusSelector: '[data-cal-action="toggleTimetable"]', preserveScroll: true });
      } else if (act === 'newEvent' && !state.timetableOnly) {
        openFormModal({ date: arg || state.selectedDate });
      }
    });

    rootEl.addEventListener('keydown', function (event) {
      var dateBtn = event.target.closest('[data-cal-date]');
      if (!dateBtn || modalState) return;
      var stepMap = state.mode === 'month'
        ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }
        : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };
      var delta = stepMap[event.key];
      if (!delta) return;
      event.preventDefault();
      var nextKey = addDays(dateBtn.dataset.calDate, delta);
      if (!nextKey) return;
      state.selectedDate = nextKey;
      render({ focusSelector: '[data-cal-date="' + nextKey + '"]', preserveScroll: true });
    });
  }

  function bindModalEvents(host) {
    if (modalBound || !host) return;
    modalBound = true;

    host.addEventListener('click', function (event) {
      if (event.target.matches('[data-cal-modal-backdrop]')) {
        closeModal();
        return;
      }
      var pickupBtn = event.target.closest('[data-cal-modal-pickup]');
      if (pickupBtn && modalState && modalState.event) {
        handlePickupAction(modalState.event.id, pickupBtn.dataset.calModalPickup);
        return;
      }
      var actBtn = event.target.closest('[data-cal-modal-action]');
      if (!actBtn) return;
      var act = actBtn.dataset.calModalAction;
      if (act === 'close') closeModal();
      else if (act === 'edit' && modalState && modalState.event) openFormModal({ editingEvent: modalState.event });
      else if (act === 'delete' && modalState && modalState.event) openDeleteConfirmModal(modalState.event);
      else if (act === 'confirmDelete') confirmDeleteCurrentEvent();
      else if (act === 'share' && modalState && modalState.event) handleShareInChat(modalState.event);
    });

    host.addEventListener('change', function (event) {
      var form = event.target.closest('#sd-cal-event-form');
      if (!form) return;
      if (event.target.name === 'time' && event.target.value) {
        var sm = parseMinutes(event.target.value);
        var em = parseMinutes(form.elements.endTime.value);
        if (sm !== null && (em === null || em <= sm)) {
          form.elements.endTime.value = minutesToFieldTime(Math.min(1439, sm + 60));
        }
      }
      syncFormDomState(form);
    });

    host.addEventListener('submit', function (event) {
      var form = event.target.closest('#sd-cal-event-form');
      if (!form) return;
      event.preventDefault();
      submitEventForm(form);
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modalState) {
          event.stopPropagation();
          closeModal();
        }
      });
    }
  }

  // ---------- Public API (`window.FamCalendar`) ----------

  function switchToCalendarTabIfAvailable() {
    if (typeof window === 'undefined') return;
    if (window.FamSchoolDayNav && typeof window.FamSchoolDayNav.switchTab === 'function') {
      window.FamSchoolDayNav.switchTab('calendar');
    } else if (typeof switchNavTab === 'function') {
      switchNavTab('calendar');
    }
  }

  function openDay(dateKey, opts) {
    var options = opts || {};
    var validKey = parseDateKey(dateKey) ? dateKey : todayDateKey();
    state.selectedDate = validKey;
    state.mode = 'day';
    if (!isKidSafe()) {
      if (options.person !== undefined) state.personId = options.person || null;
      else if (options.kidId !== undefined) state.personId = options.kidId || null;
    }
    if (options.timetableOnly !== undefined) state.timetableOnly = !!options.timetableOnly;
    if (options.showDue !== undefined) state.showDue = !!options.showDue;
    switchToCalendarTabIfAvailable();
    render();
  }

  function openTimetable(kidId) {
    state.timetableOnly = true;
    state.mode = 'week';
    if (!isKidSafe()) {
      state.personId = kidId || null;
    }
    switchToCalendarTabIfAvailable();
    render();
  }

  function openEvent(eventId, occDate) {
    var ev = findCalendarEvent(eventId, occDate);
    if (!ev) return false;
    openDetailModal(ev);
    return true;
  }

  function openCreateFromChat(draft) {
    if (state.timetableOnly) state.timetableOnly = false;
    openFormModal(draft || {});
  }

  function bootIfReady() {
    if (typeof document === 'undefined') return;
    var tab = document.getElementById('tab-calendar');
    if (!tab) return;
    if (tab.classList.contains('active')) {
      render();
    }
    if (!calendarObserver && typeof MutationObserver !== 'undefined') {
      calendarObserver = new MutationObserver(function () {
        if (tab.classList.contains('active')) {
          var rootEl = document.getElementById('sd-calendar-root');
          if (!rootEl || !rootEl.children.length) render();
        }
      });
      calendarObserver.observe(tab, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootIfReady);
    } else {
      bootIfReady();
    }
  }

  var api = {
    render: render,
    openDay: openDay,
    openTimetable: openTimetable,
    openEvent: openEvent,
    openCreateFromChat: openCreateFromChat,
    getState: getState,
    closeModal: closeModal,
    // Pure helpers (also exported for Node unit testing)
    parseDateKey: parseDateKey,
    formatDateKey: formatDateKey,
    todayDateKey: todayDateKey,
    addDays: addDays,
    diffDays: diffDays,
    mondayOf: mondayOf,
    shiftMonth: shiftMonth,
    monthGridRange: monthGridRange,
    parseMinutes: parseMinutes,
    formatTime12: formatTime12,
    formatTimeRange: formatTimeRange,
    isTimetableEntry: isTimetableEntry,
    filterCalendarItems: filterCalendarItems,
    weekAxisStartHour: weekAxisStartHour,
    layoutConcurrentEvents: layoutConcurrentEvents,
  };

  if (typeof window !== 'undefined') {
    window.FamCalendar = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
