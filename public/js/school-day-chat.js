/* ============================================================
   SCHOOL DAY — FAST-PATH FAMILY CHAT (public/js/school-day-chat.js)
   Exposes window.FamChat and exports { createChatSendQueue, ... } for Node tests.
   Non-blocking per-room send queue, deterministic clientMessageId + id
   reconciliation, swipe-right reply, 6 quick reactions, Smile drawer
   (emoji + 9 My Corner stickers + GIFs), Plus drawer (media, voice,
   Share homework, Share plan), Room picker with per-room unread counts,
   scroll anchoring with "New messages ↓", and hardware shortcuts.
   Never stores child content or drafts in localStorage.
   ============================================================ */
(function (root) {
  'use strict';

  const STICKERS = [
    { id: 'dancing-dino', label: 'Dancing dino' },
    { id: 'clever-fox', label: 'Clever fox' },
    { id: 'joyful-panda', label: 'Joyful panda' },
    { id: 'happy-capybara', label: 'Happy capybara' },
    { id: 'pizza-slice', label: 'Pizza slice' },
    { id: 'lucky-frog', label: 'Lucky frog' },
    { id: 'space-rocket', label: 'Space rocket' },
    { id: 'reading-bear', label: 'Reading bear' },
    { id: 'soccer-ball', label: 'Soccer ball' },
  ];
  const STICKER_BY_ID = new Map(STICKERS.map((s) => [s.id, s]));

  const QUICK_REACTIONS = [
    { key: 'heart', emoji: '❤️', label: 'Heart' },
    { key: 'laugh', emoji: '😂', label: 'Laugh' },
    { key: 'wow', emoji: '😮', label: 'Wow' },
    { key: 'party', emoji: '🎉', label: 'Party' },
    { key: 'fire', emoji: '🔥', label: 'Fire' },
    { key: 'thumbsup', emoji: '👍', label: 'Thumbs up' },
  ];
  const ALL_REACTION_EMOJIS = {
    heart: '❤️',
    laugh: '😂',
    wow: '😮',
    party: '🎉',
    fire: '🔥',
    thumbsup: '👍',
    sad: '😢',
    pray: '🙏',
  };

  const QUICK_EMOJIS = ['❤️', '😂', '😮', '🎉', '🔥', '👍', '🥳', '👏', '🥹', '🙌', '⚽', '💜'];

  function defaultGenerateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
    let out = 'cm_';
    for (let i = 0; i < 24; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function isEligibleCalendarText(msg) {
    if (!msg || msg.deleted || msg.id == null) return false;
    if (typeof msg.text !== 'string' || !msg.text.trim()) return false;
    if (msg.roomId && msg.roomId !== 'family') return false;
    if (msg.familyId && String(msg.familyId).startsWith('trip:')) return false;
    if (msg.card) return false;
    return true;
  }

  /* ============================================================
     PURE TESTABLE SEND QUEUE (used in browser & Node tests)
     ============================================================ */
  function createChatSendQueue(options = {}) {
    const transport = options.transport;
    const getContext = options.getContext || (() => null);
    const generateId = options.generateId || defaultGenerateId;
    const onUpdate = typeof options.onUpdate === 'function' ? options.onUpdate : () => {};
    const nowFn = typeof options.now === 'function' ? options.now : () => Date.now();

    if (typeof transport !== 'function') {
      throw new Error('createChatSendQueue requires a transport function.');
    }

    let currentEpoch = 0;
    const rooms = new Map();
    const roomQueues = new Map();
    const drainingPromises = new Map();
    const inFlightAborts = new Set();

    function readContext() {
      const raw = getContext();
      if (!raw || !raw.userId || !raw.familyId) return null;
      return {
        userId: String(raw.userId),
        familyId: String(raw.familyId),
        role: raw.role ? String(raw.role) : 'parent',
      };
    }

    function contextsMatch(a, b) {
      return !!a && !!b && a.userId === b.userId && a.familyId === b.familyId && a.role === b.role;
    }

    function ensureRoom(roomId) {
      const id = String(roomId || 'family');
      if (!rooms.has(id)) {
        rooms.set(id, {
          roomId: id,
          messages: [],
          optimistic: [],
          draft: '',
          draftGen: 0,
          replyTo: null,
          scrollTop: 0,
          atBottom: true,
          unreadCount: 0,
          reads: [],
        });
      }
      return rooms.get(id);
    }

    function setDraft(roomId, text) {
      const r = ensureRoom(roomId);
      r.draft = String(text == null ? '' : text);
      r.draftGen += 1;
      return r.draftGen;
    }

    function getDraft(roomId) {
      return ensureRoom(roomId).draft;
    }

    function getDraftGen(roomId) {
      return ensureRoom(roomId).draftGen;
    }

    function setReplyTo(roomId, replyTo) {
      const r = ensureRoom(roomId);
      r.replyTo = replyTo && replyTo.messageId
        ? {
            messageId: String(replyTo.messageId),
            senderName: String(replyTo.senderName || ''),
            snippet: String(replyTo.snippet || '').slice(0, 240),
          }
        : null;
      onUpdate(r.roomId, 'replyTo', r.replyTo);
      return r.replyTo;
    }

    function getReplyTo(roomId) {
      return ensureRoom(roomId).replyTo;
    }

    function setScroll(roomId, scrollTop, atBottom) {
      const r = ensureRoom(roomId);
      if (Number.isFinite(scrollTop)) r.scrollTop = scrollTop;
      if (typeof atBottom === 'boolean') r.atBottom = atBottom;
    }

    function getScroll(roomId) {
      const r = ensureRoom(roomId);
      return { scrollTop: r.scrollTop, atBottom: r.atBottom };
    }

    function wipeAll(reason = 'logout') {
      currentEpoch += 1;
      for (const ac of inFlightAborts) {
        try { ac.abort(); } catch (_) {}
      }
      inFlightAborts.clear();
      roomQueues.clear();
      drainingPromises.clear();
      rooms.clear();
      onUpdate(null, 'wipe', reason);
    }

    function sortMessages(list) {
      return list.slice().sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    }

    function reconcileServerMessage(roomId, serverMsg, clientMessageId) {
      const r = ensureRoom(roomId);
      const matchCid = clientMessageId || (serverMsg && serverMsg.clientMessageId) || null;
      if (matchCid) {
        r.optimistic = r.optimistic.filter((item) => item.clientMessageId !== matchCid);
      }
      if (!serverMsg || !serverMsg.id) return;
      r.optimistic = r.optimistic.filter((item) => item.serverId !== serverMsg.id);
      const idx = r.messages.findIndex((m) => m.id === serverMsg.id);
      if (idx >= 0) {
        r.messages[idx] = serverMsg;
      } else {
        r.messages.push(serverMsg);
        r.messages = sortMessages(r.messages);
      }
    }

    function mergePollMessages(roomId, msgs) {
      if (!Array.isArray(msgs) || !msgs.length) return false;
      const r = ensureRoom(roomId);
      const byId = new Map(r.messages.map((m) => [m.id, m]));
      let changed = false;
      for (const m of msgs) {
        if (!m || !m.id) continue;
        if (m.clientMessageId) {
          const beforeLen = r.optimistic.length;
          r.optimistic = r.optimistic.filter((item) => item.clientMessageId !== m.clientMessageId);
          if (r.optimistic.length !== beforeLen) changed = true;
        }
        const prev = byId.get(m.id);
        if (JSON.stringify(prev) !== JSON.stringify(m)) {
          byId.set(m.id, m);
          changed = true;
        }
      }
      if (changed) {
        r.messages = sortMessages(Array.from(byId.values()));
        onUpdate(r.roomId, 'poll', r.messages);
      }
      return changed;
    }

    function replaceServerMessages(roomId, msgs) {
      const r = ensureRoom(roomId);
      const list = Array.isArray(msgs) ? msgs.filter((m) => m && m.id) : [];
      const resolvedCids = new Set(list.map((m) => m.clientMessageId).filter(Boolean));
      const resolvedIds = new Set(list.map((m) => m.id));
      r.optimistic = r.optimistic.filter(
        (item) => !resolvedCids.has(item.clientMessageId) && !(item.serverId && resolvedIds.has(item.serverId))
      );
      r.messages = sortMessages(list);
      onUpdate(r.roomId, 'replace', r.messages);
    }

    function drainRoom(roomId) {
      if (drainingPromises.has(roomId)) return drainingPromises.get(roomId);
      const promise = (async () => {
        const queue = roomQueues.get(roomId);
        while (queue && queue.length > 0) {
          const entry = queue.shift();
          const { job, epoch } = entry;
          if (epoch !== currentEpoch) break;
          const ctx = readContext();
          if (!contextsMatch(ctx, job.expectedContext)) {
            wipeAll('context_mismatch');
            break;
          }
          const r = rooms.get(roomId);
          const opt = r && r.optimistic.find((item) => item.clientMessageId === job.clientMessageId);
          if (!opt) continue;
          opt.status = 'sending';
          opt.error = null;

          const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
          if (ac) inFlightAborts.add(ac);
          try {
            const res = await transport(job, { signal: ac ? ac.signal : undefined });
            if (ac) inFlightAborts.delete(ac);
            if (epoch !== currentEpoch) break;
            const ctxAfter = readContext();
            if (!contextsMatch(ctxAfter, job.expectedContext)) {
              wipeAll('context_mismatch');
              break;
            }
            const serverMsg = res && res.message ? res.message : null;
            if (!serverMsg || !serverMsg.id) {
              throw new Error("Couldn't confirm delivery. Please retry.");
            }
            const ackCid = (res && res.clientMessageId) || serverMsg.clientMessageId || job.clientMessageId;
            reconcileServerMessage(roomId, serverMsg, ackCid);
            onUpdate(roomId, 'sent', serverMsg);
          } catch (err) {
            if (ac) inFlightAborts.delete(ac);
            if (epoch !== currentEpoch) break;
            const status = err && Number(err.status);
            const msgText = String((err && err.message) || (err && err.body && err.body.error) || '');
            const isAttachmentOrKeyConflict = /attachment|retry key/i.test(msgText);
            if (status === 409 && !isAttachmentOrKeyConflict) {
              wipeAll('409_context_mismatch');
              onUpdate(roomId, 'context_abort', err);
              break;
            }
            const liveRoom = rooms.get(roomId);
            const failedOpt = liveRoom && liveRoom.optimistic.find((item) => item.clientMessageId === job.clientMessageId);
            if (failedOpt) {
              failedOpt.status = 'failed';
              failedOpt.error = msgText || 'Not sent';
              onUpdate(roomId, 'failed', failedOpt);
            }
          }
        }
      })().finally(() => {
        drainingPromises.delete(roomId);
      });
      drainingPromises.set(roomId, promise);
      return promise;
    }

    function enqueue(params = {}) {
      const ctx = readContext();
      if (!ctx) return { ok: false, error: 'Not signed in.' };
      const roomId = String(params.roomId || 'family');
      const r = ensureRoom(roomId);
      const capturedGen = params.draftGen !== undefined ? params.draftGen : r.draftGen;
      const replyRef = params.replyTo !== undefined ? params.replyTo : r.replyTo;
      const cleanText = String(params.text == null ? '' : params.text).trim();
      const stickerObj = params.sticker && params.sticker.id ? Object.freeze({ id: String(params.sticker.id) }) : null;
      const cardObj = params.card ? Object.freeze(Object.assign({}, params.card)) : null;
      const mediaObj = params.media ? Object.freeze(Object.assign({}, params.media)) : null;
      const replyObj = replyRef && replyRef.messageId
        ? Object.freeze({
            messageId: String(replyRef.messageId),
            senderName: String(replyRef.senderName || ''),
            snippet: String(replyRef.snippet || '').slice(0, 240),
          })
        : null;

      if (!cleanText && !mediaObj && !cardObj && !stickerObj) {
        return { ok: false, error: 'Message is empty.' };
      }

      const clientMessageId = generateId();
      const expectedContext = Object.freeze({
        userId: ctx.userId,
        familyId: ctx.familyId,
        role: ctx.role,
      });
      const payload = Object.freeze({
        text: cleanText,
        media: mediaObj,
        card: cardObj,
        sticker: stickerObj,
        replyTo: replyObj,
        buzz: !!params.buzz,
      });
      const job = Object.freeze({
        userId: ctx.userId,
        familyId: ctx.familyId,
        role: ctx.role,
        roomId,
        draftGen: capturedGen,
        payload,
        clientMessageId,
        expectedContext,
      });

      const senderMeta = params.senderMeta || {};
      const optimisticItem = {
        id: clientMessageId,
        localId: clientMessageId,
        clientMessageId,
        roomId,
        familyId: ctx.familyId,
        senderType: senderMeta.senderType || (ctx.role === 'kid' ? 'kid' : 'parent'),
        senderId: senderMeta.senderId || ctx.userId,
        postedByUserId: ctx.userId,
        senderName: senderMeta.senderName || 'You',
        text: payload.text,
        media: payload.media,
        card: payload.card,
        sticker: payload.sticker,
        replyTo: payload.replyTo,
        buzz: payload.buzz,
        createdAt: new Date(nowFn()).toISOString(),
        status: 'sending',
        error: null,
        optimistic: true,
        job,
      };
      r.optimistic.push(optimisticItem);

      if (params.clearDraft !== false) {
        if (r.draftGen === capturedGen) {
          r.draft = '';
          r.draftGen += 1;
        }
      }
      if (params.clearReply !== false && params.replyTo === undefined) {
        r.replyTo = null;
      }

      if (!roomQueues.has(roomId)) roomQueues.set(roomId, []);
      roomQueues.get(roomId).push({ job, epoch: currentEpoch });
      onUpdate(roomId, 'enqueue', optimisticItem);
      drainRoom(roomId);
      return { ok: true, clientMessageId, job, item: optimisticItem };
    }

    function retry(roomId, clientMessageId) {
      const id = String(roomId || 'family');
      const r = rooms.get(id);
      if (!r) return { ok: false, error: 'Room not found.' };
      const opt = r.optimistic.find((item) => item.clientMessageId === clientMessageId);
      if (!opt || opt.status !== 'failed') {
        return { ok: false, error: 'Message cannot be retried.' };
      }
      const ctx = readContext();
      if (!contextsMatch(ctx, opt.job.expectedContext)) {
        wipeAll('context_mismatch');
        return { ok: false, error: 'Context changed.' };
      }
      opt.status = 'sending';
      opt.error = null;
      if (!roomQueues.has(id)) roomQueues.set(id, []);
      roomQueues.get(id).push({ job: opt.job, epoch: currentEpoch });
      onUpdate(id, 'retry', opt);
      drainRoom(id);
      return { ok: true, clientMessageId, job: opt.job };
    }

    function getMessages(roomId) {
      const r = ensureRoom(roomId);
      return [...r.messages, ...r.optimistic];
    }

    function getOptimistic(roomId) {
      return ensureRoom(roomId).optimistic.slice();
    }

    async function flush(roomId) {
      if (roomId) {
        const p = drainingPromises.get(String(roomId));
        if (p) await p;
        return;
      }
      while (drainingPromises.size > 0) {
        await Promise.all(Array.from(drainingPromises.values()));
      }
    }

    return {
      enqueue,
      retry,
      mergePollMessages,
      replaceServerMessages,
      getMessages,
      getOptimistic,
      setDraft,
      getDraft,
      getDraftGen,
      setReplyTo,
      getReplyTo,
      setScroll,
      getScroll,
      ensureRoom,
      wipeAll,
      flush,
    };
  }

  /* ============================================================
     BROWSER CHAT UI (mounts into #chat-dock)
     ============================================================ */
  let stylesInjected = false;
  let initialized = false;
  let activeRoomId = 'family';
  let roomsList = [{ roomId: 'family', title: 'Family chat', kind: 'family', unreadCount: 0 }];
  let activeTray = ''; // '' | 'smile' | 'plus'
  let smileTab = 'emoji'; // 'emoji' | 'gif'
  let gifQueryTimer = null;
  let gifReqToken = 0;
  let activeDialog = null;
  let unreadBelowCount = 0;
  let activeSwipe = null;
  let pollController = null;
  let pollAbort = null;
  let roomSwitchSeq = 0;
  let globalListenersBound = false;

  const lastReadPostedByRoom = new Map();
  const roomCursors = new Map();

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

  function toast(msg) {
    if (typeof root.toast === 'function') root.toast(msg);
  }

  function getContext() {
    const u = root.sessionUser;
    const f = root.currentFamily;
    if (!u || !u.id || !f || !f.id) return null;
    return {
      userId: String(u.id),
      familyId: String(f.id),
      role: u.role === 'kid' ? 'kid' : 'parent',
    };
  }

  function senderMetaForCurrentUser() {
    const u = root.sessionUser;
    if (!u) return { senderType: 'parent', senderId: '', senderName: 'You' };
    if (u.role === 'kid') {
      return {
        senderType: 'kid',
        senderId: u.kidId || u.id,
        senderName: u.name || 'You',
      };
    }
    return {
      senderType: 'parent',
      senderId: u.id,
      senderName: u.name || 'You',
    };
  }

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
    }, opts));
    let body = null;
    try { body = await res.json(); } catch (_) {}
    if (!res.ok) {
      const err = new Error((body && body.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body;
  }

  async function transportSend(job, { signal } = {}) {
    const { roomId, payload, clientMessageId, expectedContext } = job;
    if (roomId === 'hermes') {
      const data = await apiJson('/api/hermes/thread/messages', {
        method: 'POST',
        body: JSON.stringify({ text: payload.text }),
        signal,
      });
      const msg = data && (data.message || (Array.isArray(data.messages) && data.messages[0]));
      return { message: msg, messages: data && data.messages, clientMessageId };
    }
    if (roomId.startsWith('trip:')) {
      const tripId = encodeURIComponent(roomId.slice(5));
      const url = payload.buzz ? `/api/trips/${tripId}/chat/buzz` : `/api/trips/${tripId}/chat/messages`;
      const body = payload.buzz
        ? { text: payload.text }
        : { text: payload.text, media: payload.media || undefined, clientMessageId };
      return apiJson(url, { method: 'POST', body: JSON.stringify(body), signal });
    }
    if (payload.buzz) {
      return apiJson('/api/chat/buzz', {
        method: 'POST',
        body: JSON.stringify({ text: payload.text }),
        signal,
      });
    }
    const body = {
      text: payload.text,
      clientMessageId,
      expectedContext,
    };
    if (payload.media) body.media = payload.media;
    if (payload.card) body.card = payload.card;
    if (payload.sticker) body.sticker = payload.sticker;
    if (payload.replyTo) body.replyTo = payload.replyTo;
    return apiJson('/api/chat/messages', {
      method: 'POST',
      body: JSON.stringify(body),
      signal,
    });
  }

  const queue = createChatSendQueue({
    getContext,
    transport: transportSend,
    onUpdate: handleQueueUpdate,
  });

  function syncLegacyGlobals(roomId) {
    if (roomId === 'family') {
      const msgs = queue.getMessages('family');
      if (typeof root.chatMessages !== 'undefined') root.chatMessages = msgs;
    } else if (roomId === 'hermes') {
      const msgs = queue.getMessages('hermes');
      if (typeof root.hermesMessages !== 'undefined') root.hermesMessages = msgs;
    }
    if (typeof root.chatActiveRoom !== 'undefined') root.chatActiveRoom = activeRoomId;
  }

  function handleQueueUpdate(roomId, kind, payload) {
    if (!initialized) return;
    if (kind === 'wipe') {
      unreadBelowCount = 0;
      activeTray = '';
      closeDialog();
      renderRoomHeader();
      renderFeed();
      syncComposer();
      return;
    }
    syncLegacyGlobals(roomId);
    if (kind === 'context_abort') {
      toast('Your account or family changed. Please sign in or refresh.');
      renderRoomHeader();
      renderFeed();
      syncComposer();
      return;
    }
    if (roomId !== activeRoomId) {
      if (kind === 'poll') loadRooms();
      return;
    }
    if (kind === 'enqueue') {
      renderFeed({ followEnd: true, arriveCid: payload && payload.clientMessageId });
      syncComposer();
      if (payload && (payload.sticker || payload.text === '❤️' || payload.text === '🎉')) {
        const node = document.querySelector(`[data-sd-cid="${CSS.escape(payload.clientMessageId)}"]`);
        if (node) emitBurst(node);
      }
      return;
    }
    if (kind === 'sent') {
      renderFeed({ followEnd: isNearBottom() });
      maybeMarkRead();
      if (roomId === 'hermes' && payload && typeof root.loadHermesMessages === 'function') {
        // Fetch Cuety's reply shortly if none arrived in the POST response
        setTimeout(() => { if (activeRoomId === 'hermes') loadRoom('hermes'); }, 500);
      }
      return;
    }
    if (kind === 'poll') {
      const wasBottom = isNearBottom();
      renderFeed({ followEnd: wasBottom, countNew: !wasBottom });
      if (wasBottom) maybeMarkRead();
      return;
    }
    if (kind === 'failed' || kind === 'retry' || kind === 'replace') {
      renderFeed({ followEnd: kind === 'replace' && queue.getScroll(roomId).atBottom });
      return;
    }
    if (kind === 'replyTo') {
      syncComposer();
    }
  }

  function injectStyles() {
    if (stylesInjected || typeof document === 'undefined') return;
    if (document.getElementById('sd-chat-styles')) { stylesInjected = true; return; }
    const style = document.createElement('style');
    style.id = 'sd-chat-styles';
    style.textContent = `
      .sd-chat-shell { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--sd-card, #ffffff); position: relative; }
      .sd-chat-head { display: flex; align-items: center; gap: 8px; padding: 11px 12px 11px 16px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); background: var(--sd-card, #ffffff); flex: none; }
      .sd-chat-room-btn { min-height: 44px; min-width: 44px; padding: 4px 10px 4px 6px; border: 0; background: transparent; border-radius: 14px; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font: inherit; font-size: 16.5px; font-weight: 700; letter-spacing: -0.03em; color: var(--sd-ink, #222237); margin-right: auto; min-width: 0; transition: background-color 150ms ease; }
      .sd-chat-room-btn:hover { background: var(--sd-card-2, #f5f3fa); }
      .sd-chat-room-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sd-chat-avatars { display: flex; align-items: center; flex: none; }
      .sd-chat-avatars .sd-chat-av { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: #fff; border: 2px solid var(--sd-card, #ffffff); background: var(--sd-violet, #6943ed); }
      .sd-chat-avatars .sd-chat-av + .sd-chat-av { margin-left: -9px; }
      .sd-chat-unread-pill { display: inline-grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 999px; background: var(--sd-violet, #6943ed); color: #fff; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; }
      .sd-chat-tool { min-width: 44px; min-height: 44px; width: 44px; height: 44px; border: 0; background: transparent; border-radius: 50%; display: inline-grid; place-items: center; color: var(--sd-muted, #66657a); cursor: pointer; flex: none; transition: background-color 150ms ease, color 150ms ease; }
      .sd-chat-tool:hover { background: var(--sd-card-2, #f5f3fa); color: var(--sd-ink, #222237); }
      .sd-chat-feed { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; touch-action: pan-y; padding: 16px 16px 18px; background: var(--sd-paper, #fbfaf7); }
      .sd-chat-dayline { display: flex; align-items: center; gap: 12px; margin: 8px 0 14px; font-size: 12px; font-weight: 600; color: var(--sd-muted, #66657a); }
      .sd-chat-dayline::before, .sd-chat-dayline::after { content: ''; height: 1px; flex: 1; background: var(--sd-rule, #e9e7ec); }
      .sd-msg { display: flex; align-items: flex-start; gap: 9px; margin-bottom: 14px; position: relative; transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1); }
      .sd-msg.is-mine { flex-direction: row-reverse; }
      .sd-msg.is-arrive { animation: sdMsgPop 240ms cubic-bezier(0.22, 1, 0.36, 1); }
      @keyframes sdMsgPop { from { opacity: 0.4; transform: translateY(7px) scale(0.93); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .sd-msg-av { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; color: #fff; flex: none; margin-top: 2px; overflow: hidden; }
      .sd-msg-col { min-width: 0; max-width: min(82%, 440px); display: flex; flex-direction: column; align-items: flex-start; }
      .sd-msg.is-mine .sd-msg-col { align-items: flex-end; }
      .sd-msg-meta { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--sd-muted, #66657a); margin-bottom: 4px; padding: 0 3px; font-variant-numeric: tabular-nums; }
      .sd-msg-meta strong { font-size: 13px; font-weight: 680; color: var(--sd-ink, #222237); }
      .sd-msg-bubble { display: block; text-align: left; border: 0; font: inherit; font-size: 15px; line-height: 1.42; letter-spacing: -0.01em; padding: 10px 14px; border-radius: 6px 18px 18px 18px; background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); box-shadow: 0 1px 4px rgba(34, 34, 55, 0.06), inset 0 0 0 1px var(--sd-rule, #e9e7ec); white-space: pre-wrap; overflow-wrap: anywhere; cursor: pointer; max-width: 100%; user-select: text; }
      .sd-msg.is-mine .sd-msg-bubble { background: var(--sd-violet, #6943ed); color: #ffffff; border-radius: 18px 6px 18px 18px; box-shadow: none; }
      .sd-msg-bubble.is-failed { opacity: 0.92; box-shadow: inset 0 0 0 1.5px var(--sd-danger, #b52e4d); }
      .sd-msg-quote { display: block; border-left: 2px solid currentColor; padding-left: 8px; margin-bottom: 6px; opacity: 0.85; font-size: 13px; line-height: 1.35; }
      .sd-msg-quote strong { display: block; font-size: 12px; }
      .sd-msg-sticker-btn { border: 0; background: transparent; padding: 4px; cursor: pointer; min-width: 44px; min-height: 44px; border-radius: 16px; }
      .sd-msg-sticker-btn img { display: block; width: 106px; height: 106px; object-fit: contain; }
      .sd-msg-card { display: flex; align-items: center; gap: 10px; margin-top: 6px; padding: 10px 13px; border-radius: 15px; background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); border: 1px solid rgba(105, 67, 237, 0.16); text-align: left; font: inherit; cursor: pointer; min-height: 44px; max-width: 100%; }
      .sd-msg-card.is-private { background: var(--sd-card-2, #f5f3f9); color: var(--sd-muted, #66657a); border-color: var(--sd-rule, #e9e7ec); cursor: default; }
      .sd-msg-card-body strong { display: block; font-size: 14px; font-weight: 650; }
      .sd-msg-card-body small { display: block; font-size: 12.5px; opacity: 0.85; }
      .sd-msg-rx { display: flex; flex-wrap: wrap; gap: 4px; margin-top: -5px; padding: 0 6px; position: relative; z-index: 1; }
      .sd-msg-rx-pill { min-height: 30px; min-width: 38px; padding: 2px 9px; border-radius: 999px; border: 1px solid var(--sd-rule, #e9e7ec); background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); font-size: 13.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; position: relative; }
      .sd-msg-rx-pill::after { content: ''; position: absolute; inset: -7px -3px; }
      .sd-msg-rx-pill.is-mine { background: var(--sd-wash, #f0ebff); border-color: #c8b6ff; color: var(--sd-action, #5834ce); }
      .sd-msg-delivery { margin-top: 4px; font-size: 12px; color: var(--sd-muted, #66657a); display: flex; align-items: center; gap: 6px; }
      .sd-msg-retry { min-height: 36px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--sd-danger, #b52e4d); background: transparent; color: var(--sd-danger, #b52e4d); font: inherit; font-size: 12.5px; font-weight: 650; cursor: pointer; }
      .sd-msg-deleted { font-size: 13px; color: var(--sd-muted, #66657a); font-style: italic; padding: 4px 8px; }
      .sd-msg-hover { display: none; position: absolute; top: -10px; right: 4px; background: var(--sd-card, #ffffff); border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 999px; box-shadow: 0 4px 12px rgba(34, 34, 55, 0.1); padding: 2px; gap: 2px; z-index: 2; }
      .sd-msg.is-mine .sd-msg-hover { right: auto; left: 4px; }
      @media (hover: hover) {
        .sd-msg:hover .sd-msg-hover, .sd-msg:focus-within .sd-msg-hover { display: flex; }
      }
      .sd-msg-hover button { min-width: 36px; min-height: 36px; width: 36px; height: 36px; border: 0; background: transparent; border-radius: 50%; cursor: pointer; display: grid; place-items: center; color: var(--sd-muted, #66657a); }
      .sd-msg-hover button:hover { background: var(--sd-card-2, #f5f3fa); color: var(--sd-ink, #222237); }
      .sd-chat-new-btn { position: absolute; bottom: 132px; left: 50%; transform: translateX(-50%); min-height: 40px; padding: 0 16px; border-radius: 999px; border: 0; background: var(--sd-ink, #222237); color: #ffffff; font: inherit; font-size: 13.5px; font-weight: 620; cursor: pointer; box-shadow: 0 6px 20px rgba(20, 18, 42, 0.25); z-index: 3; }
      .sd-chat-bottom { padding: 10px 12px 12px; background: var(--sd-card, #ffffff); border-top: 1px solid var(--sd-rule, #e9e7ec); flex: none; }
      .sd-chat-suggest { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 9px; scrollbar-width: none; }
      .sd-chat-suggest:empty { display: none; }
      .sd-chat-suggest button { min-height: 44px; padding: 0 14px; border-radius: 999px; border: 1px solid #e3d9ff; background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); font: inherit; font-size: 13.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }
      .sd-chat-replying { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 12px; border-left: 3px solid var(--sd-violet, #6943ed); margin-bottom: 8px; font-size: 13.5px; background: var(--sd-card-2, #f7f5fc); border-radius: 0 10px 10px 0; }
      .sd-chat-replying span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sd-chat-replying small { display: block; color: var(--sd-muted, #66657a); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sd-chat-tray { max-height: min(36dvh, 300px); overflow-y: auto; padding: 8px 4px 12px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); margin-bottom: 8px; }
      .sd-tray-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
      .sd-tray-tab { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--sd-rule, #e9e7ec); background: transparent; color: var(--sd-muted, #66657a); font: inherit; font-size: 13.5px; font-weight: 620; cursor: pointer; }
      .sd-tray-tab.is-active { background: var(--sd-wash, #f0ebff); color: var(--sd-action, #5834ce); border-color: #c8b6ff; }
      .sd-emoji-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; margin-bottom: 12px; }
      .sd-emoji-row button { min-height: 44px; font-size: 22px; border: 0; background: transparent; border-radius: 12px; cursor: pointer; }
      .sd-emoji-row button:hover { background: var(--sd-card-2, #f5f3fa); }
      .sd-sticker-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      .sd-sticker-pick { min-height: 76px; border: 1px solid var(--sd-rule, #e9e7ec); background: var(--sd-paper, #fbfaf7); border-radius: 14px; padding: 6px; display: grid; place-items: center; cursor: pointer; }
      .sd-sticker-pick:hover { background: var(--sd-wash, #f0ebff); }
      .sd-sticker-pick img { width: 64px; height: 64px; object-fit: contain; }
      .sd-gif-search { width: 100%; min-height: 44px; padding: 8px 12px; border: 1px solid var(--sd-rule, #d9d7e1); border-radius: 12px; background: var(--sd-paper, #fbfaf7); color: var(--sd-ink, #222237); font: inherit; margin-bottom: 8px; }
      .sd-gif-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
      .sd-gif-thumb { border: 0; padding: 0; border-radius: 10px; overflow: hidden; background: var(--sd-card-2, #f5f3f9); cursor: pointer; min-height: 70px; }
      .sd-gif-thumb img { width: 100%; height: 82px; object-fit: cover; display: block; }
      .sd-plus-list { display: grid; gap: 6px; }
      .sd-plus-row { width: 100%; min-height: 48px; padding: 8px 12px; border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 14px; background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); display: flex; align-items: center; gap: 12px; text-align: left; font: inherit; cursor: pointer; }
      .sd-plus-row:hover { background: var(--sd-card-2, #f5f3fa); }
      .sd-plus-row strong { display: block; font-size: 14.5px; }
      .sd-plus-row small { display: block; font-size: 12.5px; color: var(--sd-muted, #66657a); }
      .sd-chat-compose { display: flex; align-items: flex-end; gap: 4px; background: var(--sd-card-2, #f5f4f8); border-radius: 26px; padding: 4px 5px; }
      .sd-chat-compose:focus-within { box-shadow: 0 0 0 2px #ad99fd; }
      .sd-chat-compose textarea { flex: 1; min-width: 0; resize: none; border: 0; outline: none; background: transparent; color: var(--sd-ink, #222237); font: inherit; font-size: 15.5px; line-height: 22px; min-height: 44px; max-height: 120px; padding: 11px 4px; }
      .sd-chat-compose textarea::placeholder { color: var(--sd-muted, #66657a); }
      .sd-chat-compose-btn { min-width: 44px; min-height: 44px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; color: var(--sd-muted, #66657a); display: inline-grid; place-items: center; cursor: pointer; flex: none; }
      .sd-chat-compose-btn:hover { background: rgba(105, 67, 237, 0.09); color: var(--sd-ink, #222237); }
      #sd-chat-send-btn { background: var(--sd-violet, #6943ed); color: #ffffff; }
      #sd-chat-send-btn.is-heart { background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); font-size: 20px; box-shadow: 0 2px 6px rgba(34, 34, 55, 0.08); }
      .sd-confetti { position: fixed; width: 7px; height: 10px; border-radius: 3px; pointer-events: none; z-index: 9999; }
      dialog.sd-chat-dialog { width: min(460px, calc(100vw - 28px)); max-height: 86dvh; border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 24px; padding: 0; background: var(--sd-card, #ffffff); color: var(--sd-ink, #222237); box-shadow: 0 24px 80px rgba(24, 18, 56, 0.24); }
      dialog.sd-chat-dialog::backdrop { background: rgba(20, 18, 42, 0.42); backdrop-filter: blur(4px); }
      .sd-chat-dlg-head { position: sticky; top: 0; background: var(--sd-card, #ffffff); padding: 16px 18px 10px; display: flex; align-items: center; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); }
      .sd-chat-dlg-head h2 { margin: 0; font-size: 18px; font-weight: 700; }
      .sd-chat-dlg-body { padding: 14px 18px 20px; display: grid; gap: 10px; }
      .sd-rx-bar { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding-bottom: 8px; border-bottom: 1px solid var(--sd-rule, #e9e7ec); }
      .sd-rx-bar button { min-height: 46px; font-size: 22px; border: 1px solid var(--sd-rule, #e9e7ec); border-radius: 14px; background: var(--sd-paper, #fbfaf7); cursor: pointer; }
      .sd-rx-bar button.is-active { background: var(--sd-wash, #f0ebff); border-color: var(--sd-violet, #6943ed); }
      html.dark .sd-msg-card { background: rgba(166, 140, 255, 0.16); color: #d6c8ff; }
      html.dark .sd-chat-suggest button { background: rgba(166, 140, 255, 0.16); border-color: rgba(166, 140, 255, 0.35); color: #d6c8ff; }
      @media (prefers-reduced-motion: reduce) {
        .sd-msg, .sd-chat-room-btn, .sd-chat-tool { transition: none !important; animation: none !important; }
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

  function openDialog(title, html, onMount) {
    closeDialog();
    const dlg = document.createElement('dialog');
    dlg.className = 'sd-chat-dialog sd-dialog';
    dlg.setAttribute('aria-labelledby', 'sd-chat-dlg-title');
    dlg.innerHTML = `
      <div class="sd-chat-dlg-head">
        <h2 id="sd-chat-dlg-title">${esc(title)}</h2>
        <button type="button" class="sd-chat-tool" data-sd-chat-dlg-close aria-label="Close">×</button>
      </div>
      <div class="sd-chat-dlg-body">${html}</div>
    `;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) closeDialog();
    });
    dlg.querySelector('[data-sd-chat-dlg-close]')?.addEventListener('click', closeDialog);
    document.body.appendChild(dlg);
    activeDialog = dlg;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    if (typeof onMount === 'function') onMount(dlg);
  }

  function emitBurst(el) {
    if (!el || typeof document === 'undefined') return;
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    if (!r || !r.width) return;
    const colors = ['#6943ed', '#ffa61b', '#ff647a', '#21c2a3'];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('i');
      const a = (i * Math.PI) / 6;
      p.className = 'sd-confetti';
      p.style.background = colors[i % colors.length];
      p.style.left = `${Math.min(root.innerWidth - 40, r.left + r.width * 0.65)}px`;
      p.style.top = `${r.top + r.height / 2}px`;
      document.body.appendChild(p);
      if (typeof p.animate === 'function') {
        p.animate(
          [
            { transform: 'scale(0.4)', opacity: 1 },
            { transform: `translate(${Math.cos(a) * 64}px, ${Math.sin(a) * 62 - 30}px) rotate(180deg)`, opacity: 0 },
          ],
          { duration: 480 + i * 14, easing: 'ease-out' }
        ).onfinish = () => p.remove();
      } else {
        setTimeout(() => p.remove(), 500);
      }
    }
  }

  function senderNameFor(msg) {
    if (!msg) return '';
    if (msg.senderName) return msg.senderName;
    if (msg.senderType === 'agent') return 'Cuety';
    const fam = root.currentFamily;
    if (msg.senderType === 'kid' && fam && Array.isArray(fam.kids)) {
      const k = fam.kids.find((x) => x.id === msg.senderId);
      if (k && k.name) return k.name;
    }
    if (fam && Array.isArray(fam.parents)) {
      const p = fam.parents.find((x) => x.id === msg.senderId);
      if (p && p.name) return p.name;
    }
    if (root.sessionUser && (msg.senderId === root.sessionUser.id || msg.postedByUserId === root.sessionUser.id)) {
      return root.sessionUser.name || 'You';
    }
    return 'Family';
  }

  function isOwnMessage(msg) {
    const u = root.sessionUser;
    if (!u || !msg) return false;
    if (msg.optimistic) return true;
    if (u.role === 'kid') return msg.senderType === 'kid' && msg.senderId === u.kidId;
    if (msg.postedByUserId) return msg.postedByUserId === u.id;
    return (msg.senderType === 'parent' || msg.senderType === 'member') && msg.senderId === u.id;
  }

  function senderColorFor(msg) {
    if (!msg) return 'var(--sd-violet, #6943ed)';
    if (msg.senderType === 'agent') return '#153b34';
    if (msg.senderType === 'kid' && typeof root.kidColorFor === 'function') {
      return root.kidColorFor(msg.senderId) || 'var(--sd-violet, #6943ed)';
    }
    return isOwnMessage(msg) ? 'var(--sd-violet, #6943ed)' : '#4B7BF5';
  }

  function formatTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function dayHeading(iso) {
    if (!iso) return 'Today';
    const d = new Date(iso);
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    const dKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (dKey === todayKey) return 'Today';
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yKey = `${yest.getFullYear()}-${yest.getMonth()}-${yest.getDate()}`;
    if (dKey === yKey) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function currentRoomMeta() {
    return roomsList.find((r) => r.roomId === activeRoomId) || {
      roomId: activeRoomId,
      title: activeRoomId === 'hermes' ? 'Cuety' : 'Family chat',
      kind: activeRoomId === 'hermes' ? 'assistant' : 'family',
      unreadCount: 0,
    };
  }

  function totalUnreadOtherRooms() {
    return roomsList
      .filter((r) => r.roomId !== activeRoomId)
      .reduce((acc, r) => acc + (Number(r.unreadCount) || 0), 0);
  }

  function renderDockStructure(dock) {
    if (dock.querySelector('#sd-chat-shell')) return;
    const resizeHandle = dock.querySelector('#chat-dock-resize-handle');
    const resizeHtml = resizeHandle ? resizeHandle.outerHTML : `<div class="chat-dock-resize-handle" id="chat-dock-resize-handle" role="separator" tabindex="0" aria-label="Resize family chat" aria-orientation="vertical" aria-valuemin="296" aria-valuemax="520" aria-valuenow="340" aria-controls="chat-dock"></div>`;
    dock.innerHTML = `
      ${resizeHtml}
      <div id="sd-chat-shell" class="sd-chat-shell">
        <div class="sd-chat-head" id="sd-chat-head">
          <button type="button" class="sd-chat-room-btn" id="sd-chat-room-btn" aria-haspopup="dialog" aria-label="Switch conversation">
            <span class="sd-chat-avatars" id="chat-dock-avatars"></span>
            <span class="sd-chat-room-title" id="sd-chat-room-title">Family chat</span>
            <span aria-hidden="true">▾</span>
            <span class="sd-chat-unread-pill" id="chat-unread-badge" hidden>0</span>
          </button>
          <button type="button" class="sd-chat-tool" id="sd-chat-expand-btn" aria-label="Expand chat" title="Expand chat">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </button>
          <button type="button" class="sd-chat-tool" id="sd-chat-menu-btn" aria-label="Chat options" title="Chat options">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
          </button>
        </div>
        <div class="sd-chat-feed" id="chat-messages" role="log" aria-label="Messages" aria-live="polite"></div>
        <button type="button" class="sd-chat-new-btn" id="sd-chat-new-btn" hidden>New messages ↓</button>
        <div class="sd-chat-bottom" id="sd-chat-bottom">
          <div class="sd-chat-suggest" id="sd-chat-suggest"></div>
          <div class="sd-chat-replying" id="sd-chat-replying" hidden></div>
          <div class="sd-chat-tray" id="sd-chat-tray" hidden></div>
          <div class="chat-voice-bar" id="chat-voice-bar" role="group" aria-label="Voice message recorder" hidden>
            <button type="button" class="chat-voice-cancel" aria-label="Cancel voice message">×</button>
            <span class="chat-voice-rec-dot" aria-hidden="true"></span>
            <span class="chat-voice-rec-time" aria-hidden="true">0:00</span>
            <span class="chat-voice-rec-status" role="status" aria-live="polite"></span>
            <button type="button" class="btn-primary chat-voice-send" aria-label="Stop and send voice message" hidden>Send</button>
          </div>
          <form id="chat-send-form" class="sd-chat-compose">
            <button type="button" class="sd-chat-compose-btn" id="sd-chat-plus-btn" aria-label="Add photo, voice, or share from planner" aria-expanded="false">+</button>
            <textarea id="chat-input" rows="1" maxlength="4000" placeholder="Message family…" aria-label="Message"></textarea>
            <button type="button" class="sd-chat-compose-btn" id="sd-chat-smile-btn" aria-label="Emoji, stickers, and GIFs" aria-expanded="false">☺</button>
            <button type="submit" class="sd-chat-compose-btn is-heart" id="sd-chat-send-btn" aria-label="Send a heart"><span aria-hidden="true">❤️</span></button>
          </form>
        </div>
      </div>
    `;
    bindDockEvents(dock);
  }

  function renderRoomHeader() {
    const titleEl = document.getElementById('sd-chat-room-title');
    const avatarsEl = document.getElementById('chat-dock-avatars');
    const badgeEl = document.getElementById('chat-unread-badge');
    const expandBtn = document.getElementById('sd-chat-expand-btn');
    const meta = currentRoomMeta();

    if (titleEl) titleEl.textContent = meta.title || 'Family chat';
    if (avatarsEl) {
      const fam = root.currentFamily;
      if (meta.kind === 'assistant') {
        avatarsEl.innerHTML = '<span class="sd-chat-av" style="background:#153b34">✦</span>';
      } else if (fam) {
        const people = (fam.parents || []).slice(0, 2).concat((fam.kids || []).slice(0, 2));
        avatarsEl.innerHTML = people.slice(0, 3).map((p) => {
          const color = p.color || (typeof root.kidColorFor === 'function' && root.kidColorFor(p.id)) || '#6943ed';
          return `<span class="sd-chat-av" style="background:${esc(color)}">${esc((p.name || 'F')[0].toUpperCase())}</span>`;
        }).join('');
      }
    }
    const otherUnread = totalUnreadOtherRooms();
    if (badgeEl) {
      badgeEl.textContent = otherUnread > 9 ? '9+' : String(otherUnread);
      badgeEl.hidden = otherUnread === 0;
    }
    const fabBadge = document.getElementById('chat-fab-badge');
    if (fabBadge) {
      const famUnread = (roomsList.find((r) => r.roomId === 'family')?.unreadCount || 0) + otherUnread;
      fabBadge.textContent = famUnread > 9 ? '9+' : String(famUnread);
      fabBadge.hidden = famUnread === 0;
    }
    if (expandBtn) {
      const isFull = document.querySelector('.app-shell.is-chat-full') || document.body.classList.contains('full');
      expandBtn.setAttribute('aria-label', isFull ? 'Back to planner' : 'Expand chat');
      expandBtn.title = isFull ? 'Back to planner' : 'Expand chat';
    }
  }

  function isNearBottom() {
    const feed = document.getElementById('chat-messages');
    if (!feed) return true;
    return feed.scrollHeight - feed.scrollTop - feed.clientHeight < 54;
  }

  function scrollToBottom() {
    const feed = document.getElementById('chat-messages');
    const newBtn = document.getElementById('sd-chat-new-btn');
    if (feed) {
      feed.scrollTop = feed.scrollHeight;
      queue.setScroll(activeRoomId, feed.scrollTop, true);
    }
    unreadBelowCount = 0;
    if (newBtn) newBtn.hidden = true;
  }

  function renderMessageCard(m) {
    const card = m.card;
    if (!card || !card.type) return '';
    if (card.type === 'hermes-nudge' && typeof root.renderHermesNudgeCard === 'function') {
      return root.renderHermesNudgeCard(m);
    }
    if (card.type === 'meal-plan-draft' && typeof root.renderMealPlanReviewAction === 'function') {
      return root.renderMealPlanReviewAction(m);
    }
    if (card.type === 'news') {
      let url;
      try { url = new URL(card.url); } catch (_) { return ''; }
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      return `<a class="sd-msg-card" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">📰</span>
        <span class="sd-msg-card-body"><strong>${esc(card.title || 'Read story')}</strong><small>${esc(card.source || url.hostname)} · Read article ↗</small></span>
      </a>`;
    }
    if (card.type === 'homework') {
      if (card.private) {
        return `<div class="sd-msg-card is-private" aria-label="Private assignment">
          <span aria-hidden="true">🔒</span>
          <span class="sd-msg-card-body"><strong>Private assignment</strong><small>Visible to the assigned child and parents</small></span>
        </div>`;
      }
      return `<button type="button" class="sd-msg-card" data-card-type="homework" data-card-id="${esc(card.id || '')}">
        <span aria-hidden="true">📚</span>
        <span class="sd-msg-card-body"><strong>${esc(card.title || 'Homework')}</strong><small>Open assignment</small></span>
      </button>`;
    }
    if (card.type === 'event') {
      return `<button type="button" class="sd-msg-card" data-card-type="event" data-card-id="${esc(card.id || '')}">
        <span aria-hidden="true">📅</span>
        <span class="sd-msg-card-body"><strong>${esc(card.title || 'Plan')}</strong><small>Open in Calendar</small></span>
      </button>`;
    }
    return '';
  }

  function renderBubbleHtml(m, arriveCid) {
    if (m.deleted) {
      return `<div class="sd-msg-deleted" data-chat-id="${esc(m.id)}">Message deleted</div>`;
    }
    const own = isOwnMessage(m);
    const name = senderNameFor(m);
    const color = senderColorFor(m);
    const time = formatTime(m.createdAt);
    const arrive = arriveCid && m.clientMessageId === arriveCid ? ' is-arrive' : '';
    const stickerMeta = m.sticker && m.sticker.id ? STICKER_BY_ID.get(m.sticker.id) : null;
    const myId = root.sessionUser && root.sessionUser.id;
    const reactions = Array.isArray(m.reactions) ? m.reactions.filter((r) => r && r.userIds && r.userIds.length) : [];

    const quoteHtml = m.replyTo
      ? `<span class="sd-msg-quote"><strong>${esc(m.replyTo.senderName || 'Reply')}</strong>${esc(m.replyTo.snippet || '')}</span>`
      : '';
    const textHtml = m.text
      ? (typeof root.linkifyChatText === 'function' ? root.linkifyChatText(m.text) : esc(m.text))
      : '';
    const mediaHtml = m.media && typeof root.renderChatMedia === 'function' ? root.renderChatMedia(m.media) : '';
    const cardHtml = renderMessageCard(m);
    const stickerHtml = stickerMeta
      ? `<button type="button" class="sd-msg-sticker-btn" data-msg-action="menu" data-mid="${esc(m.id)}" aria-label="${esc(stickerMeta.label)} sticker from ${esc(name)}"><img src="/img/stickers/${esc(stickerMeta.id)}.png" alt="${esc(stickerMeta.label)}" width="106" height="106" loading="lazy"></button>`
      : '';

    const hasBubbleBody = !!(quoteHtml || textHtml || mediaHtml);
    const bubbleEl = hasBubbleBody
      ? `<div class="sd-msg-bubble${m.status === 'failed' ? ' is-failed' : ''}" data-msg-bubble="1" data-mid="${esc(m.id)}">${quoteHtml}${textHtml}${mediaHtml}</div>`
      : '';

    const rxHtml = (!m.optimistic && reactions.length)
      ? `<div class="sd-msg-rx">${reactions.map((r) => {
          const emoji = ALL_REACTION_EMOJIS[r.key];
          if (!emoji) return '';
          const mine = !!(myId && r.userIds.includes(myId));
          const who = Array.isArray(r.names) ? r.names.join(', ') : '';
          return `<button type="button" class="sd-msg-rx-pill${mine ? ' is-mine' : ''}" data-msg-react="${esc(r.key)}" data-mid="${esc(m.id)}" aria-pressed="${mine}" title="${esc(who)}">${emoji}${r.userIds.length > 1 ? ` <span>${r.userIds.length}</span>` : ''}</button>`;
        }).join('')}</div>`
      : '';

    let deliveryHtml = '';
    if (own) {
      if (m.status === 'failed') {
        deliveryHtml = `<div class="sd-msg-delivery"><span style="color:var(--sd-danger,#b52e4d)">Not sent</span><button type="button" class="sd-msg-retry" data-msg-retry="${esc(m.clientMessageId)}">Retry</button></div>`;
      } else if (m.status === 'sending') {
        deliveryHtml = `<div class="sd-msg-delivery">Sending...</div>`;
      }
    }

    const avatarHtml = own
      ? ''
      : (m.senderType === 'kid' && typeof root.kidAvatarMarkup === 'function'
          ? `<span class="sd-msg-av" style="background:${esc(color)}" aria-hidden="true">${root.kidAvatarMarkup(m.senderId)}</span>`
          : `<span class="sd-msg-av" style="background:${esc(color)}" aria-hidden="true">${m.senderType === 'agent' ? '✦' : esc(name.trim().slice(0, 1).toUpperCase())}</span>`);

    const hoverHtml = (!m.optimistic && activeRoomId !== 'hermes')
      ? `<div class="sd-msg-hover">
          <button type="button" data-msg-action="reply" data-mid="${esc(m.id)}" aria-label="Reply" title="Reply">↩</button>
          <button type="button" data-msg-action="menu" data-mid="${esc(m.id)}" aria-label="Message actions" title="More">•••</button>
        </div>`
      : '';

    return `<article class="sd-msg${own ? ' is-mine' : ''}${arrive}" data-chat-id="${esc(m.id)}" ${m.clientMessageId ? `data-sd-cid="${esc(m.clientMessageId)}"` : ''}>
      ${avatarHtml}
      <div class="sd-msg-col">
        <div class="sd-msg-meta">${own ? '' : `<strong>${esc(name)}</strong>`}<span>${esc(time)}</span></div>
        ${bubbleEl}
        ${cardHtml}
        ${stickerHtml}
        ${rxHtml}
        ${deliveryHtml}
      </div>
      ${hoverHtml}
    </article>`;
  }

  function renderFeed({ followEnd = false, countNew = false, arriveCid = null } = {}) {
    const feed = document.getElementById('chat-messages');
    const newBtn = document.getElementById('sd-chat-new-btn');
    if (!feed) return;
    const prevScrollTop = feed.scrollTop;
    const prevCount = feed.querySelectorAll('.sd-msg').length;
    const msgs = queue.getMessages(activeRoomId);

    if (!msgs.length) {
      const emptyCopy = activeRoomId === 'hermes'
        ? (isKid() ? 'Ask Cuety a question or get a step-by-step homework hint.' : 'Ask Cuety anything about your family\'s day.')
        : 'Your family\'s corner. Say hi!';
      feed.innerHTML = `<p class="sd-school-meta" style="text-align:center;margin-top:32px">${esc(emptyCopy)}</p>`;
      if (newBtn) newBtn.hidden = true;
      return;
    }

    let lastDay = '';
    const chunks = [];
    for (const m of msgs) {
      const day = dayHeading(m.createdAt);
      if (day !== lastDay) {
        chunks.push(`<div class="sd-chat-dayline">${esc(day)}</div>`);
        lastDay = day;
      }
      chunks.push(renderBubbleHtml(m, arriveCid));
    }

    const r = queue.ensureRoom(activeRoomId);
    const seenBy = activeRoomId === 'family' && typeof root.chatSeenByLine === 'function' ? root.chatSeenByLine() : null;
    if (seenBy && seenBy.text) {
      chunks.push(`<div class="sd-msg-delivery" style="justify-content:flex-end;margin-top:4px">${esc(seenBy.text)}</div>`);
    }

    feed.innerHTML = chunks.join('');
    if (typeof root.FamChatVoice !== 'undefined' && typeof root.FamChatVoice.hydrateAll === 'function') {
      root.FamChatVoice.hydrateAll(feed);
    }

    const nextCount = feed.querySelectorAll('.sd-msg').length;
    if (followEnd) {
      scrollToBottom();
    } else {
      feed.scrollTop = prevScrollTop;
      if (countNew && nextCount > prevCount) {
        unreadBelowCount += (nextCount - prevCount);
        if (newBtn) {
          newBtn.textContent = `${unreadBelowCount} new message${unreadBelowCount === 1 ? '' : 's'} ↓`;
          newBtn.hidden = false;
        }
      }
    }
    void r;
  }

  function findPickupSuggestionEvent() {
    if (isKid() || activeRoomId !== 'family') return null;
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const events = typeof root.mergedCalendarEvents === 'function' ? root.mergedCalendarEvents() : [];
    return events.find((ev) =>
      ev && ev.date === todayIso && !ev.driverMemberId &&
      /pickup|pick up|pick-up/i.test(String(ev.title || ''))
    ) || null;
  }

  function renderSuggestions() {
    const el = document.getElementById('sd-chat-suggest');
    const draft = document.getElementById('chat-input');
    if (!el) return;
    const hasDraft = !!(draft && draft.value.trim());
    const hasReply = !!queue.getReplyTo(activeRoomId);
    if (hasDraft || hasReply || activeTray || activeRoomId === 'hermes') {
      el.innerHTML = '';
      el.hidden = true;
      return;
    }

    const msgs = queue.getMessages(activeRoomId).filter((m) => !m.deleted);
    const latest = msgs[msgs.length - 1];
    const pickupEv = findPickupSuggestionEvent();
    const chips = [];

    if (pickupEv && activeRoomId === 'family') {
      chips.push({ action: 'pickup', eventId: pickupEv.id, label: `I'll pick up` });
    }
    if (latest && !isOwnMessage(latest)) {
      if (/\?|time|when|where|pickup|pick up/i.test(String(latest.text || ''))) {
        chips.push({ action: 'quick', text: 'What time?', label: 'What time?' });
      }
      if (chips.length < 3) chips.push({ action: 'quick', text: 'On my way!', label: 'On my way!' });
      if (chips.length < 3) chips.push({ action: 'quick', text: '👍', label: '👍' });
    }

    if (!chips.length) {
      el.innerHTML = '';
      el.hidden = true;
      return;
    }

    el.hidden = false;
    el.innerHTML = chips.slice(0, 3).map((c, idx) =>
      `<button type="button" data-suggest-idx="${idx}">${esc(c.label)}</button>`
    ).join('');
    el.querySelectorAll('button').forEach((btn, idx) => {
      btn.addEventListener('click', () => handleSuggestionClick(chips[idx]));
    });
  }

  async function handleSuggestionClick(chip) {
    if (!chip) return;
    if (chip.action === 'pickup' && chip.eventId) {
      try {
        const res = await apiJson(`/api/calendar/events/${encodeURIComponent(chip.eventId)}/pickup`, {
          method: 'POST',
          body: JSON.stringify({ action: 'claim' }),
        });
        if (typeof root.loadFamilyEvents === 'function') await root.loadFamilyEvents();
        if (root.FamToday && typeof root.FamToday.render === 'function') root.FamToday.render();
        else if (typeof root.renderTodayScreen === 'function') root.renderTodayScreen();
        if (root.FamCalendar && typeof root.FamCalendar.render === 'function') root.FamCalendar.render();
        await loadRoom('family');
        toast(res && res.event ? `You're picking up for ${res.event.title}.` : 'Pickup confirmed.');
      } catch (err) {
        if (err && err.status === 409) {
          if (typeof root.loadFamilyEvents === 'function') await root.loadFamilyEvents();
          if (root.FamToday && typeof root.FamToday.render === 'function') root.FamToday.render();
          toast((err.body && err.body.error) || 'Pickup already claimed.');
        } else {
          toast((err && err.message) || 'Could not claim pickup.');
        }
      }
      return;
    }
    if (chip.action === 'quick' && chip.text) {
      submitMessage({ text: chip.text, clearDraft: false });
    }
  }

  function syncComposer() {
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('sd-chat-send-btn');
    const replyEl = document.getElementById('sd-chat-replying');
    const plusBtn = document.getElementById('sd-chat-plus-btn');
    const smileBtn = document.getElementById('sd-chat-smile-btn');

    if (input) {
      const storedDraft = queue.getDraft(activeRoomId);
      if (input.value !== storedDraft && document.activeElement !== input) {
        input.value = storedDraft;
      }
      input.placeholder = activeRoomId === 'hermes'
        ? 'Message Cuety…'
        : activeRoomId.startsWith('trip:') ? 'Message trip…' : 'Message family…';
      input.style.height = 'auto';
      input.style.height = `${Math.min(120, Math.max(44, input.scrollHeight))}px`;
    }

    const reply = queue.getReplyTo(activeRoomId);
    if (replyEl) {
      replyEl.hidden = !reply;
      if (reply) {
        replyEl.innerHTML = `
          <span>Replying to <strong>${esc(reply.senderName || 'Message')}</strong><small>${esc(reply.snippet || '')}</small></span>
          <button type="button" class="sd-chat-tool" id="sd-chat-cancel-reply" aria-label="Cancel reply">×</button>
        `;
        replyEl.querySelector('#sd-chat-cancel-reply')?.addEventListener('click', () => {
          queue.setReplyTo(activeRoomId, null);
        });
      } else {
        replyEl.innerHTML = '';
      }
    }

    const hasText = !!(input && input.value.trim());
    if (sendBtn) {
      if (hasText) {
        sendBtn.classList.remove('is-heart');
        sendBtn.setAttribute('aria-label', 'Send message');
        sendBtn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M2.3 20.5 22 12 2.3 3.5v6.6L16 12 2.3 13.9z"/></svg>';
      } else {
        sendBtn.classList.add('is-heart');
        sendBtn.setAttribute('aria-label', reply ? `Send heart to ${reply.senderName || 'message'}` : 'Send a heart');
        sendBtn.innerHTML = '<span aria-hidden="true">❤️</span>';
      }
    }

    const isHermes = activeRoomId === 'hermes';
    if (plusBtn) {
      plusBtn.hidden = isHermes;
      plusBtn.setAttribute('aria-expanded', String(activeTray === 'plus'));
    }
    if (smileBtn) {
      smileBtn.hidden = isHermes;
      smileBtn.setAttribute('aria-expanded', String(activeTray === 'smile'));
    }

    renderSuggestions();
  }

  function closeTray() {
    activeTray = '';
    const tray = document.getElementById('sd-chat-tray');
    if (tray) {
      tray.hidden = true;
      tray.innerHTML = '';
    }
    syncComposer();
  }

  function openTray(kind) {
    if (activeRoomId === 'hermes') return;
    if (activeTray === kind) {
      closeTray();
      return;
    }
    activeTray = kind;
    renderTray();
    syncComposer();
  }

  function renderTray() {
    const tray = document.getElementById('sd-chat-tray');
    if (!tray || !activeTray) return;
    tray.hidden = false;

    if (activeTray === 'smile') {
      tray.innerHTML = `
        <div class="sd-tray-tabs" role="tablist">
          <button type="button" class="sd-tray-tab${smileTab === 'emoji' ? ' is-active' : ''}" data-smile-tab="emoji" role="tab" aria-selected="${smileTab === 'emoji'}">Emoji &amp; stickers</button>
          <button type="button" class="sd-tray-tab${smileTab === 'gif' ? ' is-active' : ''}" data-smile-tab="gif" role="tab" aria-selected="${smileTab === 'gif'}">GIFs</button>
        </div>
        <div id="sd-smile-panel"></div>
      `;
      tray.querySelectorAll('[data-smile-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          smileTab = btn.dataset.smileTab;
          renderTray();
        });
      });
      const panel = tray.querySelector('#sd-smile-panel');
      if (smileTab === 'emoji') {
        panel.innerHTML = `
          <div class="sd-emoji-row">${QUICK_EMOJIS.map((em) => `<button type="button" data-insert-emoji="${esc(em)}" aria-label="Insert ${esc(em)}">${em}</button>`).join('')}</div>
          <div class="sd-sticker-grid">${STICKERS.map((s) => `<button type="button" class="sd-sticker-pick" data-send-sticker="${esc(s.id)}" aria-label="Send ${esc(s.label)} sticker"><img src="/img/stickers/${esc(s.id)}.png" alt="${esc(s.label)}" width="64" height="64"></button>`).join('')}</div>
        `;
        panel.querySelectorAll('[data-insert-emoji]').forEach((btn) => {
          btn.addEventListener('click', () => insertEmojiIntoDraft(btn.dataset.insertEmoji));
        });
        panel.querySelectorAll('[data-send-sticker]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.sendSticker;
            closeTray();
            submitMessage({ sticker: { id }, clearDraft: false });
          });
        });
      } else {
        panel.innerHTML = `
          <input type="search" id="sd-gif-search" class="sd-gif-search" placeholder="Search GIFs..." aria-label="Search GIFs" autocomplete="off">
          <div id="sd-gif-grid" class="sd-gif-grid"><p class="sd-school-meta">Loading GIFs...</p></div>
        `;
        const searchInput = panel.querySelector('#sd-gif-search');
        searchInput.addEventListener('input', () => {
          clearTimeout(gifQueryTimer);
          gifQueryTimer = setTimeout(() => loadGifsIntoTray(searchInput.value.trim()), 320);
        });
        loadGifsIntoTray('');
      }
      return;
    }

    if (activeTray === 'plus') {
      const canVoice = activeRoomId === 'family' && typeof root.FamChatVoice !== 'undefined';
      const canMedia = (activeRoomId === 'family' || activeRoomId.startsWith('trip:')) && typeof root.FamChatMedia !== 'undefined';
      const canSharePlanner = activeRoomId === 'family';
      tray.innerHTML = `
        <div class="sd-plus-list">
          ${canMedia ? `<button type="button" class="sd-plus-row" data-plus="media"><span aria-hidden="true">📷</span><span><strong>Photo or video</strong><small>Compressed on this device</small></span></button>` : ''}
          ${canVoice ? `<button type="button" class="sd-plus-row" data-plus="voice"><span aria-hidden="true">🎤</span><span><strong>Voice message</strong><small>Record up to 60 seconds</small></span></button>` : ''}
          ${canSharePlanner ? `<button type="button" class="sd-plus-row" data-plus="homework"><span aria-hidden="true">📚</span><span><strong>Share homework</strong><small>Link an assignment card</small></span></button>` : ''}
          ${canSharePlanner ? `<button type="button" class="sd-plus-row" data-plus="plan"><span aria-hidden="true">📅</span><span><strong>Share a plan</strong><small>Link a calendar event</small></span></button>` : ''}
          <button type="button" class="sd-plus-row" data-plus="buzz"><span aria-hidden="true">🔔</span><span><strong>Send a buzz</strong><small>Urgent family alert</small></span></button>
        </div>
      `;
      tray.querySelectorAll('[data-plus]').forEach((btn) => {
        btn.addEventListener('click', () => handlePlusAction(btn.dataset.plus));
      });
    }
  }

  async function loadGifsIntoTray(q) {
    const token = ++gifReqToken;
    const grid = document.getElementById('sd-gif-grid');
    if (!grid) return;
    grid.innerHTML = '<p class="sd-school-meta">Loading GIFs...</p>';
    try {
      const gifs = q
        ? (root.auth && typeof root.auth.searchGifs === 'function' ? await root.auth.searchGifs(q) : (await apiJson(`/api/gifs/search?q=${encodeURIComponent(q)}`)).gifs || [])
        : (root.auth && typeof root.auth.trendingGifs === 'function' ? await root.auth.trendingGifs() : (await apiJson('/api/gifs/trending')).gifs || []);
      if (token !== gifReqToken) return;
      if (!gifs.length) {
        grid.innerHTML = '<p class="sd-school-meta">No GIFs found.</p>';
        return;
      }
      grid.innerHTML = gifs.map((g, idx) =>
        `<button type="button" class="sd-gif-thumb" data-gif-idx="${idx}" aria-label="${esc(g.title || 'Send GIF')}"><img src="${esc(g.previewUrl)}" alt="${esc(g.title || 'GIF')}" loading="lazy"></button>`
      ).join('');
      grid.querySelectorAll('[data-gif-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const g = gifs[Number(btn.dataset.gifIdx)];
          if (!g) return;
          closeTray();
          submitMessage({
            media: { type: 'gif', url: g.url, previewUrl: g.previewUrl, width: g.width || 0, height: g.height || 0 },
            clearDraft: false,
          });
        });
      });
    } catch (_) {
      if (token === gifReqToken && grid) grid.innerHTML = '<p class="sd-school-meta">GIFs unavailable right now.</p>';
    }
  }

  function insertEmojiIntoDraft(emoji) {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const start = input.selectionStart != null ? input.selectionStart : input.value.length;
    const end = input.selectionEnd != null ? input.selectionEnd : input.value.length;
    const next = input.value.slice(0, start) + emoji + input.value.slice(end);
    input.value = next;
    queue.setDraft(activeRoomId, next);
    const caret = start + emoji.length;
    input.focus();
    if (typeof input.setSelectionRange === 'function') input.setSelectionRange(caret, caret);
    syncComposer();
  }

  function handlePlusAction(action) {
    closeTray();
    if (action === 'media') {
      if (!root.FamChatMedia) { toast('Attachments are still loading.'); return; }
      const ctx = getContext();
      const targetRoom = activeRoomId;
      root.FamChatMedia.open({
        roomId: targetRoom,
        isCurrent: () => {
          const live = getContext();
          return !!live && !!ctx && live.userId === ctx.userId && live.familyId === ctx.familyId && activeRoomId === targetRoom;
        },
        onSent: (message) => {
          if (message) queue.mergePollMessages(targetRoom, [message]);
        },
      });
      return;
    }
    if (action === 'voice') {
      if (!root.FamChatVoice) { toast('Voice messages are still loading.'); return; }
      const ctx = getContext();
      const btn = document.getElementById('sd-chat-plus-btn');
      const bar = document.getElementById('chat-voice-bar');
      root.FamChatVoice.record({
        button: btn,
        bar,
        roomId: 'family',
        isCurrent: () => {
          const live = getContext();
          return !!live && !!ctx && live.userId === ctx.userId && live.familyId === ctx.familyId && activeRoomId === 'family';
        },
        send: async (media) => {
          const res = await transportSend({
            roomId: 'family',
            payload: { text: '', media, buzz: false },
            clientMessageId: defaultGenerateId(),
            expectedContext: ctx,
          });
          if (res && res.message) queue.mergePollMessages('family', [res.message]);
        },
      });
      return;
    }
    if (action === 'homework') {
      openShareHomeworkPicker();
      return;
    }
    if (action === 'plan') {
      openSharePlanPicker();
      return;
    }
    if (action === 'buzz') {
      openBuzzModal();
    }
  }

  async function openShareHomeworkPicker() {
    let items = Array.isArray(root.homeworkItems) ? root.homeworkItems.slice() : [];
    if (!items.length) {
      try {
        const res = await apiJson('/api/homework');
        items = Array.isArray(res && res.homework) ? res.homework : [];
      } catch (_) {}
    }
    if (isKid() && root.sessionUser && root.sessionUser.kidId) {
      items = items.filter((h) => h.kidId === root.sessionUser.kidId);
    }
    const openItems = items.filter((h) => h && h.status !== 'done').slice(0, 15);
    const listHtml = openItems.length
      ? openItems.map((h) => `<button type="button" class="sd-plus-row" data-share-hw="${esc(h.id)}">
          <span aria-hidden="true">📚</span>
          <span><strong>${esc(h.title)}</strong><small>${esc(h.subject ? `${h.subject} · ` : '')}Due ${esc(h.dueDate || 'soon')}</small></span>
        </button>`).join('')
      : '<p class="sd-school-meta">No open homework items to share.</p>';

    openDialog('Share homework', `<div class="sd-plus-list">${listHtml}</div>`, (dlg) => {
      dlg.querySelectorAll('[data-share-hw]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hw = openItems.find((h) => h.id === btn.dataset.shareHw);
          closeDialog();
          if (hw) shareHomework(hw.id, hw.title);
        });
      });
    });
  }

  async function openSharePlanPicker() {
    let events = typeof root.mergedCalendarEvents === 'function' ? root.mergedCalendarEvents() : [];
    if (!events.length) {
      try {
        const res = await apiJson('/api/calendar/events');
        events = Array.isArray(res && res.events) ? res.events : [];
      } catch (_) {}
    }
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const ownKid = isKid() && root.sessionUser ? root.sessionUser.kidId : null;
    const upcoming = events
      .filter((ev) => ev && ev.date >= todayIso && !(ev.sourceType === 'timetable' || (ev.notes === 'Timetable' && ev.category === 'school')))
      .filter((ev) => !ownKid || ev.kidId == null || ev.kidId === ownKid)
      .slice(0, 15);

    const listHtml = upcoming.length
      ? upcoming.map((ev) => `<button type="button" class="sd-plus-row" data-share-ev="${esc(ev.id)}">
          <span aria-hidden="true">📅</span>
          <span><strong>${esc(ev.title)}</strong><small>${esc(ev.date)}${ev.time ? ` · ${esc(ev.time)}` : ''}</small></span>
        </button>`).join('')
      : '<p class="sd-school-meta">No upcoming events to share.</p>';

    openDialog('Share a plan', `<div class="sd-plus-list">${listHtml}</div>`, (dlg) => {
      dlg.querySelectorAll('[data-share-ev]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ev = upcoming.find((e) => e.id === btn.dataset.shareEv);
          closeDialog();
          if (ev) shareEvent(ev.id, ev.title, ev.time || ev.date);
        });
      });
    });
  }

  function openBuzzModal(prefillText = '') {
    openDialog(
      'Send a buzz',
      `<p class="sd-school-meta" style="margin-top:0">Buzz sends an urgent alert notification to everyone in this chat.</p>
       <form id="sd-buzz-form">
         <input id="sd-buzz-input" type="text" maxlength="400" required placeholder="What needs attention right now?" value="${esc(prefillText)}" style="width:100%;min-height:46px;padding:10px 12px;border:1px solid var(--sd-rule,#d9d7e1);border-radius:12px">
         <button type="submit" class="sd-school-btn sd-school-btn-primary sd-school-btn-wide" style="margin-top:12px">Send buzz</button>
       </form>`,
      (dlg) => {
        const input = dlg.querySelector('#sd-buzz-input');
        input?.focus();
        dlg.querySelector('#sd-buzz-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const text = input.value.trim();
          if (!text) return;
          closeDialog();
          submitMessage({ text, buzz: true, clearDraft: false });
        });
      }
    );
  }

  function openMessageMenu(messageId) {
    const msgs = queue.getMessages(activeRoomId);
    const m = msgs.find((x) => x.id === messageId);
    if (!m || m.deleted || m.optimistic) return;
    const name = senderNameFor(m);
    const myId = root.sessionUser && root.sessionUser.id;
    const isHermes = activeRoomId === 'hermes';
    const isTrip = activeRoomId.startsWith('trip:');
    const canDelete = isTrip ? true : !isKid();
    const canCal = isEligibleCalendarText(m);
    const canShop = !isHermes && !isTrip && !!(m.text && m.text.trim()) && !m.card && typeof root.openShoppingComposerFromChatMessage === 'function';
    const canToday = !isKid() && !isHermes && !isTrip && !!(m.text && m.text.trim()) && !(m.card && m.card.type === 'event') && typeof root.openTodayActionComposerFromChatMessage === 'function';
    const canPin = !!(m.text && m.text.trim()) && typeof root.handlePinChatMessage === 'function';

    const rxHtml = !isHermes
      ? `<div class="sd-rx-bar">${QUICK_REACTIONS.map((rx) => {
          const active = Array.isArray(m.reactions) && m.reactions.some((r) => r.key === rx.key && myId && r.userIds.includes(myId));
          return `<button type="button" class="${active ? 'is-active' : ''}" data-dlg-react="${esc(rx.key)}" aria-label="${esc(rx.label)}">${rx.emoji}</button>`;
        }).join('')}</div>`
      : '';

    const actionsHtml = `
      ${rxHtml}
      <div class="sd-plus-list">
        ${!isHermes ? `<button type="button" class="sd-plus-row" data-dlg-act="reply"><span aria-hidden="true">↩</span><span><strong>Reply</strong><small>Quote this message</small></span></button>` : ''}
        ${canCal ? `<button type="button" class="sd-plus-row" data-dlg-act="calendar"><span aria-hidden="true">📅</span><span><strong>Add to calendar</strong><small>Turn this into a family event</small></span></button>` : ''}
        ${!isHermes ? `<button type="button" class="sd-plus-row" data-dlg-act="flag"><span aria-hidden="true">🚩</span><span><strong>Flag</strong><small>Report for a parent to review</small></span></button>` : ''}
        ${canPin ? `<button type="button" class="sd-plus-row" data-dlg-act="pin"><span aria-hidden="true">📌</span><span><strong>Pin to notes</strong></span></button>` : ''}
        ${canToday ? `<button type="button" class="sd-plus-row" data-dlg-act="today"><span aria-hidden="true">⊕</span><span><strong>Add to Today</strong></span></button>` : ''}
        ${canShop ? `<button type="button" class="sd-plus-row" data-dlg-act="shopping"><span aria-hidden="true">🛒</span><span><strong>Add to shopping</strong></span></button>` : ''}
        ${!isHermes && m.text ? `<button type="button" class="sd-plus-row" data-dlg-act="buzz"><span aria-hidden="true">🔔</span><span><strong>Buzz family</strong></span></button>` : ''}
        ${canDelete ? `<button type="button" class="sd-plus-row" data-dlg-act="delete" style="color:var(--sd-danger,#b52e4d)"><span aria-hidden="true">🗑</span><span><strong>Delete message</strong></span></button>` : ''}
      </div>
    `;

    openDialog(`${name} · ${formatTime(m.createdAt)}`, actionsHtml, (dlg) => {
      dlg.querySelectorAll('[data-dlg-react]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.dlgReact;
          closeDialog();
          reactToMessage(m.id, key);
        });
      });
      dlg.querySelectorAll('[data-dlg-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.dlgAct;
          closeDialog();
          if (act === 'reply') startReply(m.id);
          else if (act === 'calendar') addToCalendarFromMessage(m);
          else if (act === 'flag') openFlagModal(m.id);
          else if (act === 'pin') root.handlePinChatMessage(m.id);
          else if (act === 'today') root.openTodayActionComposerFromChatMessage(m.id);
          else if (act === 'shopping') root.openShoppingComposerFromChatMessage(m.id);
          else if (act === 'buzz') openBuzzModal(m.text);
          else if (act === 'delete') deleteMessage(m.id);
        });
      });
    });
  }

  function startReply(messageId) {
    const msgs = queue.getMessages(activeRoomId);
    const m = msgs.find((x) => x.id === messageId);
    if (!m || m.deleted) return;
    const snippet = m.text || (m.media ? 'Attachment' : m.sticker ? 'Sticker' : m.card ? (m.card.title || 'Card') : '');
    queue.setReplyTo(activeRoomId, {
      messageId: m.id,
      senderName: senderNameFor(m),
      snippet: snippet.slice(0, 120),
    });
    const input = document.getElementById('chat-input');
    if (input) input.focus();
  }

  function addToCalendarFromMessage(m) {
    if (!isEligibleCalendarText(m)) return;
    const text = String(m.text || '').trim();
    if (root.FamCalendar && typeof root.FamCalendar.openCreateFromChat === 'function') {
      root.FamCalendar.openCreateFromChat({
        title: text.slice(0, 120),
        notes: text,
        sourceMessageId: m.id,
      });
      return;
    }
    if (typeof root.openAddEventModalFromChatMessage === 'function') {
      root.openAddEventModalFromChatMessage(m.id);
    }
  }

  async function reactToMessage(messageId, key) {
    if (activeRoomId === 'hermes') return;
    const url = activeRoomId.startsWith('trip:')
      ? `/api/trips/${encodeURIComponent(activeRoomId.slice(5))}/chat/messages/${encodeURIComponent(messageId)}/reactions`
      : `/api/chat/messages/${encodeURIComponent(messageId)}/reactions`;
    try {
      const res = await apiJson(url, {
        method: 'POST',
        body: JSON.stringify({ reaction: key }),
      });
      if (res && res.message) queue.mergePollMessages(activeRoomId, [res.message]);
    } catch (err) {
      toast((err && err.message) || 'Could not react.');
    }
  }

  function openFlagModal(messageId) {
    openDialog(
      'Flag this message?',
      `<p class="sd-school-meta" style="margin-top:0">A parent will be able to review this message.</p>
       <form id="sd-flag-form">
         <input id="sd-flag-reason" type="text" maxlength="300" placeholder="Optional reason" style="width:100%;min-height:46px;padding:10px 12px;border:1px solid var(--sd-rule,#d9d7e1);border-radius:12px">
         <button type="submit" class="sd-school-btn sd-school-btn-primary sd-school-btn-wide" style="margin-top:12px">Flag message</button>
       </form>`,
      (dlg) => {
        dlg.querySelector('#sd-flag-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const reason = dlg.querySelector('#sd-flag-reason').value.trim();
          const url = activeRoomId.startsWith('trip:')
            ? `/api/trips/${encodeURIComponent(activeRoomId.slice(5))}/chat/messages/${encodeURIComponent(messageId)}/flag`
            : `/api/chat/messages/${encodeURIComponent(messageId)}/flag`;
          try {
            await apiJson(url, { method: 'POST', body: JSON.stringify({ reason }) });
            closeDialog();
            toast('Message reported. A parent will review it.');
          } catch (err) {
            toast((err && err.message) || 'Could not flag message.');
          }
        });
      }
    );
  }

  async function deleteMessage(messageId) {
    if (typeof root.confirm === 'function' && !root.confirm('Delete this message?')) return;
    const url = activeRoomId.startsWith('trip:')
      ? `/api/trips/${encodeURIComponent(activeRoomId.slice(5))}/chat/messages/${encodeURIComponent(messageId)}`
      : `/api/chat/messages/${encodeURIComponent(messageId)}`;
    try {
      const res = await apiJson(url, { method: 'DELETE' });
      if (res && res.message) queue.mergePollMessages(activeRoomId, [res.message]);
    } catch (err) {
      toast((err && err.message) || 'Could not delete message.');
    }
  }

  function submitMessage({ text, media = null, card = null, sticker = null, buzz = false, clearDraft = true } = {}) {
    const input = document.getElementById('chat-input');
    const draftGen = queue.getDraftGen(activeRoomId);
    const effectiveText = text !== undefined ? text : (input ? input.value.trim() : '');
    const res = queue.enqueue({
      roomId: activeRoomId,
      text: effectiveText,
      media,
      card,
      sticker,
      buzz,
      draftGen,
      clearDraft,
      senderMeta: senderMetaForCurrentUser(),
    });
    if (!res.ok) {
      if (res.error && res.error !== 'Message is empty.') toast(res.error);
      return res;
    }
    if (clearDraft && input) {
      input.value = queue.getDraft(activeRoomId);
      input.focus({ preventScroll: true });
    }
    syncComposer();
    return res;
  }

  function handleSend(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input ? input.value.trim() : '';
    if (!text) {
      // Empty composer -> one-tap Heart
      return submitMessage({ text: '❤️', clearDraft: false });
    }
    return submitMessage({ text, clearDraft: true });
  }

  async function shareHomework(homeworkId, title) {
    if (!homeworkId) return;
    if (activeRoomId !== 'family') await switchRoom('family');
    const text = isKid() ? 'Can someone help me with this homework?' : `Homework reminder: ${title || ''}`.trim();
    submitMessage({ text, card: { type: 'homework', id: homeworkId, title: title || 'Homework' }, clearDraft: false });
  }

  async function shareEvent(eventId, title, whenText) {
    if (!eventId) return;
    if (activeRoomId !== 'family') await switchRoom('family');
    const text = [title, whenText].filter(Boolean).join(' · ') || 'Shared a plan';
    submitMessage({ text, card: { type: 'event', id: eventId, title: title || 'Event' }, clearDraft: false });
  }

  async function loadRooms() {
    if (!getContext()) return [];
    try {
      const data = await apiJson('/api/chat/rooms');
      if (Array.isArray(data) && data.length) {
        roomsList = data;
        renderRoomHeader();
      }
      return roomsList;
    } catch (_) {
      return roomsList;
    }
  }

  async function loadRoom(roomId = activeRoomId) {
    const ctx = getContext();
    if (!ctx) return;
    const seq = roomSwitchSeq;
    let url = '/api/chat/messages';
    if (roomId === 'hermes') url = '/api/hermes/thread/messages?limit=50';
    else if (roomId.startsWith('trip:')) url = `/api/trips/${encodeURIComponent(roomId.slice(5))}/chat/messages`;
    try {
      const data = await apiJson(url);
      if (seq !== roomSwitchSeq) return;
      const live = getContext();
      if (!live || live.userId !== ctx.userId || live.familyId !== ctx.familyId) return;
      const msgs = Array.isArray(data && data.messages) ? data.messages : [];
      queue.replaceServerMessages(roomId, msgs);
      if (msgs.length) roomCursors.set(roomId, msgs[msgs.length - 1].id);
      if (roomId === 'family' && data && Array.isArray(data.reads)) {
        if (typeof root.applyChatReads === 'function') root.applyChatReads(data.reads);
      }
      maybeMarkRead(roomId);
    } catch (_) {}
  }

  async function maybeMarkRead(roomId = activeRoomId) {
    if (typeof document === 'undefined' || document.hidden) return;
    const msgs = queue.getMessages(roomId).filter((m) => !m.optimistic && m.id);
    const latest = msgs[msgs.length - 1];
    if (!latest || lastReadPostedByRoom.get(roomId) === latest.id) return;
    lastReadPostedByRoom.set(roomId, latest.id);
    try {
      if (roomId.startsWith('trip:')) {
        await apiJson(`/api/trips/${encodeURIComponent(roomId.slice(5))}/chat/read`, {
          method: 'POST',
          body: JSON.stringify({ messageId: latest.id }),
        });
      } else {
        await apiJson('/api/chat/read', {
          method: 'POST',
          body: JSON.stringify({ roomId, messageId: latest.id }),
        });
      }
      const room = roomsList.find((r) => r.roomId === roomId);
      if (room) room.unreadCount = 0;
      renderRoomHeader();
    } catch (_) {
      if (lastReadPostedByRoom.get(roomId) === latest.id) lastReadPostedByRoom.delete(roomId);
    }
  }

  function stopPolling() {
    if (pollController) pollController.abort();
    pollController = null;
    if (pollAbort) { pollAbort.abort(); pollAbort = null; }
  }

  function startPolling() {
    stopPolling();
    if (!getContext()) return;
    const ac = new AbortController();
    pollController = ac;
    const roomId = activeRoomId;
    (async () => {
      while (pollController === ac && !ac.signal.aborted) {
        if (typeof document !== 'undefined' && document.hidden) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        const cursor = roomCursors.get(roomId) || '';
        const base = roomId === 'hermes'
          ? '/api/hermes/thread/messages'
          : roomId.startsWith('trip:')
            ? `/api/trips/${encodeURIComponent(roomId.slice(5))}/chat/messages`
            : '/api/chat/messages';
        const qs = `?afterId=${encodeURIComponent(cursor)}&wait=1`;
        const started = Date.now();
        try {
          pollAbort = new AbortController();
          const res = await fetch(base + qs, { credentials: 'same-origin', signal: pollAbort.signal });
          if (pollController !== ac || ac.signal.aborted) break;
          if (!res.ok) throw new Error(`poll ${res.status}`);
          const data = await res.json().catch(() => null);
          const updated = Array.isArray(data && data.updated) ? data.updated : [];
          const incoming = Array.isArray(data && data.messages) ? data.messages : [];
          if (updated.length) queue.mergePollMessages(roomId, updated);
          if (incoming.length) {
            queue.mergePollMessages(roomId, incoming);
            roomCursors.set(roomId, incoming[incoming.length - 1].id);
          }
          if (roomId === 'family' && data && Array.isArray(data.reads) && typeof root.applyChatReads === 'function') {
            root.applyChatReads(data.reads);
          }
          if (!incoming.length && Date.now() - started < 1000) {
            await new Promise((r) => setTimeout(r, 900));
          }
        } catch (err) {
          if (pollController !== ac || ac.signal.aborted) break;
          if (err && err.name === 'AbortError') continue;
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
    })();
  }

  async function switchRoom(roomId) {
    const target = String(roomId || 'family');
    const feed = document.getElementById('chat-messages');
    const input = document.getElementById('chat-input');
    if (feed) queue.setScroll(activeRoomId, feed.scrollTop, isNearBottom());
    if (input) queue.setDraft(activeRoomId, input.value);

    roomSwitchSeq += 1;
    activeRoomId = target;
    unreadBelowCount = 0;
    closeTray();
    if (target !== 'family' && typeof root.FamChatVoice !== 'undefined' && typeof root.FamChatVoice.cancel === 'function') {
      root.FamChatVoice.cancel();
    }
    syncLegacyGlobals(target);
    renderRoomHeader();
    if (input) input.value = queue.getDraft(target);
    syncComposer();
    const savedScroll = queue.getScroll(target);
    renderFeed({ followEnd: savedScroll.atBottom });
    if (feed && !savedScroll.atBottom) feed.scrollTop = savedScroll.scrollTop;
    await loadRoom(target);
    startPolling();
  }

  async function openRoomPicker() {
    await loadRooms();
    const rows = roomsList.map((r) => {
      const icon = r.kind === 'assistant' ? '✦' : r.kind === 'trip' ? '✈' : '💬';
      const badge = r.unreadCount ? `<span class="sd-chat-unread-pill">${r.unreadCount > 9 ? '9+' : r.unreadCount}</span>` : '';
      const activeLabel = r.roomId === activeRoomId ? 'Current conversation' : (r.kind === 'trip' ? `${r.memberCount || 0} members` : r.kind === 'assistant' ? 'Private assistant' : 'Family members');
      return `<button type="button" class="sd-plus-row" data-pick-room="${esc(r.roomId)}">
        <span aria-hidden="true">${icon}</span>
        <span style="flex:1"><strong>${esc(r.title)}</strong><small>${esc(activeLabel)}</small></span>
        ${badge}
      </button>`;
    }).join('');

    openDialog('Conversations', `<div class="sd-plus-list">${rows}</div>`, (dlg) => {
      dlg.querySelectorAll('[data-pick-room]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.pickRoom;
          closeDialog();
          switchRoom(id);
        });
      });
    });
  }

  function openChatOptionsMenu() {
    const meta = currentRoomMeta();
    openDialog(
      'Chat options',
      `<div class="sd-plus-list">
        <button type="button" class="sd-plus-row" data-opt="rooms"><span aria-hidden="true">💬</span><span><strong>Switch conversation</strong><small>${esc(meta.title)}</small></span></button>
        <button type="button" class="sd-plus-row" data-opt="read"><span aria-hidden="true">✓</span><span><strong>Mark as read</strong><small>Update your read receipt</small></span></button>
        <button type="button" class="sd-plus-row" data-opt="bottom"><span aria-hidden="true">↓</span><span><strong>Jump to latest</strong></span></button>
      </div>`,
      (dlg) => {
        dlg.querySelector('[data-opt="rooms"]')?.addEventListener('click', () => { closeDialog(); openRoomPicker(); });
        dlg.querySelector('[data-opt="read"]')?.addEventListener('click', () => { closeDialog(); maybeMarkRead(); });
        dlg.querySelector('[data-opt="bottom"]')?.addEventListener('click', () => { closeDialog(); scrollToBottom(); });
      }
    );
  }

  function bindDockEvents(dock) {
    const feed = dock.querySelector('#chat-messages');
    const form = dock.querySelector('#chat-send-form');
    const input = dock.querySelector('#chat-input');
    const newBtn = dock.querySelector('#sd-chat-new-btn');

    dock.querySelector('#sd-chat-room-btn')?.addEventListener('click', openRoomPicker);
    dock.querySelector('#sd-chat-menu-btn')?.addEventListener('click', openChatOptionsMenu);
    dock.querySelector('#sd-chat-expand-btn')?.addEventListener('click', () => {
      const isFull = document.querySelector('.app-shell.is-chat-full') || document.body.classList.contains('full');
      if (isFull && root.FamSchoolDayNav && typeof root.FamSchoolDayNav.exitChat === 'function') {
        root.FamSchoolDayNav.exitChat();
      } else if (root.FamSchoolDayNav && typeof root.FamSchoolDayNav.switchTab === 'function') {
        root.FamSchoolDayNav.switchTab(isFull ? 'today' : 'chat');
      } else if (typeof root.switchNavTab === 'function') {
        root.switchNavTab(isFull ? 'today' : 'chat');
      }
      renderRoomHeader();
    });

    dock.querySelector('#sd-chat-plus-btn')?.addEventListener('click', () => openTray('plus'));
    dock.querySelector('#sd-chat-smile-btn')?.addEventListener('click', () => openTray('smile'));
    newBtn?.addEventListener('click', () => { scrollToBottom(); maybeMarkRead(); });

    form?.addEventListener('submit', handleSend);

    input?.addEventListener('input', () => {
      queue.setDraft(activeRoomId, input.value);
      syncComposer();
    });

    input?.addEventListener('keydown', (e) => {
      const isMobileTouch = root.matchMedia && root.matchMedia('(max-width: 900px) and (pointer: coarse)').matches;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && !isMobileTouch) {
        e.preventDefault();
        if (input.value.trim()) handleSend(e);
      }
    });

    feed?.addEventListener('scroll', () => {
      const atBottom = isNearBottom();
      queue.setScroll(activeRoomId, feed.scrollTop, atBottom);
      if (atBottom) {
        unreadBelowCount = 0;
        if (newBtn) newBtn.hidden = true;
        maybeMarkRead();
      }
    });

    feed?.addEventListener('click', (e) => {
      const retryBtn = e.target.closest('[data-msg-retry]');
      if (retryBtn) {
        queue.retry(activeRoomId, retryBtn.dataset.msgRetry);
        return;
      }
      const reactBtn = e.target.closest('[data-msg-react]');
      if (reactBtn) {
        reactToMessage(reactBtn.dataset.mid, reactBtn.dataset.msgReact);
        return;
      }
      const cardBtn = e.target.closest('[data-card-type]');
      if (cardBtn) {
        const type = cardBtn.dataset.cardType;
        const id = cardBtn.dataset.cardId;
        if (type === 'homework') {
          if (root.FamHomework && typeof root.FamHomework.openDetail === 'function') root.FamHomework.openDetail(id);
          else if (typeof root.openHomeworkDetail === 'function') root.openHomeworkDetail(id);
          else if (typeof root.switchNavTab === 'function') root.switchNavTab('homework');
        } else if (type === 'event') {
          if (root.FamCalendar && typeof root.FamCalendar.openEvent === 'function') root.FamCalendar.openEvent(id);
        }
        return;
      }
      const actBtn = e.target.closest('[data-msg-action]');
      if (actBtn) {
        const act = actBtn.dataset.msgAction;
        if (act === 'reply') startReply(actBtn.dataset.mid);
        else if (act === 'menu') openMessageMenu(actBtn.dataset.mid);
        return;
      }
      const bubble = e.target.closest('[data-msg-bubble]');
      if (bubble && !e.target.closest('a, button, audio, video, .chat-voice')) {
        openMessageMenu(bubble.dataset.mid);
      }
    });

    // Touch swipe-right (55px predominantly horizontal) sets quoted reply
    feed?.addEventListener('touchstart', (e) => {
      const t = e.touches && e.touches[0];
      if (!t || t.clientX < 24) { activeSwipe = null; return; }
      const row = e.target.closest('.sd-msg');
      const mid = row && row.dataset.chatId;
      if (!row || !mid || row.querySelector('[data-msg-retry]')) { activeSwipe = null; return; }
      activeSwipe = { x: t.clientX, y: t.clientY, mid, row, moved: false };
    }, { passive: true });

    feed?.addEventListener('touchmove', (e) => {
      if (!activeSwipe) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      const dx = t.clientX - activeSwipe.x;
      const dy = t.clientY - activeSwipe.y;
      if (Math.abs(dy) > 32 && !activeSwipe.moved) {
        activeSwipe = null;
        return;
      }
      if (dx > 12 && dx > Math.abs(dy) * 1.5) {
        activeSwipe.moved = true;
        if (!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
          activeSwipe.row.style.transform = `translateX(${Math.min(dx * 0.45, 32)}px)`;
        }
      }
    }, { passive: true });

    feed?.addEventListener('touchend', (e) => {
      if (!activeSwipe) return;
      const { row, x, y, mid } = activeSwipe;
      activeSwipe = null;
      row.style.transform = '';
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - x;
      const dy = t.clientY - y;
      if (dx >= 55 && Math.abs(dy) < 32 && dx > Math.abs(dy) * 1.5) {
        if (e.cancelable) e.preventDefault();
        startReply(mid);
      }
    }, { passive: false });

    feed?.addEventListener('touchcancel', () => {
      if (activeSwipe && activeSwipe.row) activeSwipe.row.style.transform = '';
      activeSwipe = null;
    }, { passive: true });
  }

  function bindGlobalListeners() {
    if (globalListenersBound || typeof document === 'undefined') return;
    globalListenersBound = true;
    document.addEventListener('keydown', (e) => {
      if (!initialized) return;
      if (e.key === 'Escape') {
        if (activeDialog && activeDialog.open) {
          closeDialog();
          return;
        }
        if (activeTray) {
          closeTray();
          return;
        }
        if (queue.getReplyTo(activeRoomId)) {
          queue.setReplyTo(activeRoomId, null);
          return;
        }
        const isFull = document.querySelector('.app-shell.is-chat-full') || document.body.classList.contains('full');
        if (isFull && root.FamSchoolDayNav && typeof root.FamSchoolDayNav.exitChat === 'function') {
          root.FamSchoolDayNav.exitChat();
        }
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        if (document.querySelector('dialog[open]')) return;
        e.preventDefault();
        const isCalendar = document.querySelector('.app-shell.isCalendar');
        const isPhone = root.matchMedia && root.matchMedia('(max-width: 900px)').matches;
        if ((isCalendar || isPhone) && root.FamSchoolDayNav && typeof root.FamSchoolDayNav.switchTab === 'function') {
          root.FamSchoolDayNav.switchTab('chat');
        }
        document.getElementById('chat-input')?.focus();
      }
    });
  }

  function init() {
    if (typeof document === 'undefined') return;
    injectStyles();
    const dock = document.getElementById('chat-dock');
    if (!dock) return;
    renderDockStructure(dock);
    bindGlobalListeners();
    initialized = true;
    renderRoomHeader();
    syncComposer();
    loadRooms();
    loadRoom(activeRoomId).then(() => {
      startPolling();
    });
  }

  function onTabChange(tab) {
    if (!initialized) return;
    renderRoomHeader();
    if (tab !== 'calendar') maybeMarkRead();
    if (tab === 'chat') {
      document.getElementById('chat-input')?.focus({ preventScroll: true });
      scrollToBottom();
    }
  }

  function onLogout() {
    stopPolling();
    roomSwitchSeq += 1;
    activeRoomId = 'family';
    roomsList = [{ roomId: 'family', title: 'Family chat', kind: 'family', unreadCount: 0 }];
    roomCursors.clear();
    lastReadPostedByRoom.clear();
    queue.wipeAll('logout');
  }

  const api = {
    init,
    isInitialized: () => initialized,
    getActiveRoom: () => activeRoomId,
    getQueue: () => queue,
    render: () => renderFeed({ followEnd: isNearBottom() }),
    renderMessages: () => renderFeed({ followEnd: isNearBottom() }),
    onTabChange,
    onLogout,
    switchRoom,
    openRoomPicker,
    handleSend,
    loadRooms,
    loadRoom,
    shareHomework,
    shareEvent,
    createChatSendQueue,
    STICKERS,
    QUICK_REACTIONS,
    isEligibleCalendarText,
  };

  root.FamChat = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
