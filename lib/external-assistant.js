"use strict";
/**
 * Outside assistant for a parent's Hermes seat (docs/EXTERNAL-ASSISTANT.md).
 *
 * A parent can hand their Hermes seat to an outside agent such as Cuety. From
 * then on that parent's private Hermes thread and their own @Hermes messages
 * in the family room go to the agent instead of the built-in assistant:
 *
 *   - pushed at once to the agent's HTTPS webhook (Standard Webhooks
 *     signature, secret stored encrypted), when the parent saved one, and
 *   - always queued for fametc_assistant_inbox, so a client without a public
 *     webhook can poll instead.
 *
 * The agent answers with fametc_assistant_reply and makes changes with the
 * MCP write tools. The choice is per parent: the other parent's messages,
 * and every kid message, never leave FamETC through this path.
 */
const crypto = require("crypto");
const dns = require("node:dns");
const https = require("node:https");
const net = require("node:net");
const db = require("./db");
const datacrypto = require("./datacrypto");
const chat = require("./chat");
const store = require("./store");
const { publicIPv4 } = require("./article-preview");

const FIELD = "externalAssistant";
const APPS = { cuety: "Cuety", other: "Another app" };
const INBOX_MAX = 50;
const TEXT_MAX = 4000;
const RECENT_HERMES = 5;
const TIMEOUT_MS = 8000;
const RETRY_DELAYS_MS = [0, 5000, 30000];
const SECRET_RE = /^whsec_[A-Za-z0-9+/=]{24,200}$/;

function hermes() { return require("./hermes"); }
function hermesThreads() { return require("./hermes-threads"); }
function family() { return require("./family"); }

// ---------------------------------------------------------------- storage
function all(fam) {
  const value = fam && fam[FIELD];
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function entryFor(fam, userId) {
  const map = all(fam);
  const entry = map && typeof userId === "string" ? map[userId] : null;
  return entry && typeof entry === "object" && APPS[entry.app] && (fam.parentIds || []).includes(userId) ? entry : null;
}
function sealSecret(secret) {
  const key = datacrypto.loadKey();
  return key ? datacrypto.encrypt(secret, key) : secret;
}
function openSecret(stored) {
  if (typeof stored !== "string" || !stored) return null;
  if (!datacrypto.isEncrypted(stored)) return stored;
  const key = datacrypto.loadKey();
  if (!key) return null;
  try { return datacrypto.decrypt(stored, key); } catch (_) { return null; }
}

/** Public view for Settings: never includes the secret. */
function statusFor(fam, userId) {
  const entry = entryFor(fam, userId);
  if (!entry) return { mode: "builtin" };
  return {
    mode: "external",
    app: entry.app,
    appName: APPS[entry.app],
    connectedAt: entry.connectedAt,
    webhookUrl: entry.webhook ? entry.webhook.url : null,
    pending: Array.isArray(entry.inbox) ? entry.inbox.length : 0,
    lastDelivery: entry.lastDelivery || null,
  };
}

function webhookURL(value) {
  if (typeof value !== "string" || value.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(value)) throw new Error("Use the HTTPS webhook link your assistant app gave you.");
  let url;
  try { url = new URL(value); } catch (_) { throw new Error("Use the HTTPS webhook link your assistant app gave you."); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash || (url.port && url.port !== "443")
    || !url.hostname.includes(".") || /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(url.hostname)
    || net.isIP(url.hostname.replace(/^\[|\]$/g, ""))) {
    throw new Error("The webhook must be a public https:// link on a domain name.");
  }
  return url;
}

/**
 * Turn the outside assistant on or off for one parent.
 * { mode: "builtin" } switches back; { mode: "external", app, webhookUrl?, secret? } hands the seat over.
 * Leaving webhookUrl empty means the app polls fametc_assistant_inbox instead.
 */
function configure(fam, userId, input) {
  if (!fam || !(fam.parentIds || []).includes(userId)) return { error: "Only a parent can choose their assistant.", status: 403 };
  const body = input && typeof input === "object" ? input : {};
  if (body.mode === "builtin") {
    const map = all(fam);
    if (map && map[userId]) { delete map[userId]; if (!Object.keys(map).length) delete fam[FIELD]; db.persist(); }
    return { status: statusFor(fam, userId) };
  }
  if (body.mode !== "external") return { error: "Choose the built-in assistant or an outside app.", status: 400 };
  const app = APPS[body.app] ? body.app : "cuety";
  const previous = entryFor(fam, userId);
  let webhook = null;
  const rawUrl = typeof body.webhookUrl === "string" ? body.webhookUrl.trim() : "";
  if (rawUrl) {
    let url;
    try { url = webhookURL(rawUrl); } catch (error) { return { error: error.message, status: 400 }; }
    const secret = typeof body.secret === "string" ? body.secret.trim() : "";
    if (secret && !SECRET_RE.test(secret)) return { error: "The signing secret should start with whsec_ (copy it from your assistant app).", status: 400 };
    const keep = !secret && previous && previous.webhook && previous.webhook.url === url.href ? previous.webhook.secret : null;
    if (!secret && !keep) return { error: "Paste the signing secret that came with the webhook link.", status: 400 };
    webhook = { url: url.href, secret: secret ? sealSecret(secret) : keep };
  }
  const map = all(fam) || (fam[FIELD] = {});
  map[userId] = {
    app,
    connectedAt: previous ? previous.connectedAt : new Date().toISOString(),
    webhook,
    inbox: previous && Array.isArray(previous.inbox) ? previous.inbox : [],
    lastDelivery: previous && previous.webhook && webhook && previous.webhook.url === webhook.url ? previous.lastDelivery || null : null,
  };
  db.persist();
  return { status: statusFor(fam, userId) };
}

/** Which parent a scope key's Hermes message belongs to, when that parent handed their seat over. */
function ownerFor(fam, scopeKey, message) {
  if (!fam || !message || message.senderType !== "parent" || !message.postedByUserId) return null;
  const userId = message.postedByUserId;
  if (hermesThreads().isHermesScope(scopeKey)) {
    if (hermesThreads().scopeFor(userId) !== scopeKey) return null;
  } else if (scopeKey !== fam.id) {
    return null;
  }
  return entryFor(fam, userId) ? userId : null;
}

/** True when this parent's Hermes seat belongs to an outside app (so the built-in assistant stays quiet). */
function handles(fam, scopeKey, message) { return ownerFor(fam, scopeKey, message) !== null; }

// ---------------------------------------------------------------- delivery
function roomIdFor(fam, scopeKey) { return scopeKey === fam.id ? "family" : "hermes"; }
function scopeForRoom(fam, userId, roomId) {
  if (roomId === "family") return fam.id;
  if (roomId === "hermes") return hermesThreads().scopeFor(userId);
  return null;
}
function senderName(userId) {
  const user = store.getUser(userId);
  return (user && user.data && user.data.profile && user.data.profile.name) || "Parent";
}
function recentHermes(scopeKey, message) {
  return chat.listMessages(scopeKey, { limit: 30 })
    .filter((m) => m.senderType === "agent" && !m.deleted && m.text && m.createdAt <= message.createdAt)
    .slice(-RECENT_HERMES)
    .map((m) => ({ at: m.createdAt, text: String(m.text).slice(0, 400) }));
}
function eventFor(fam, scopeKey, message) {
  return {
    type: "fametc.assistant.message",
    familyId: fam.id,
    roomId: roomIdFor(fam, scopeKey),
    messageId: message.id,
    createdAt: message.createdAt,
    from: { userId: message.postedByUserId, name: senderName(message.postedByUserId), role: "parent" },
    text: String(message.text || "").slice(0, TEXT_MAX),
    recentHermes: recentHermes(scopeKey, message),
    replyWith: "fametc_assistant_reply",
  };
}

/** Standard Webhooks v1 signature: base64 HMAC-SHA256 of "id.timestamp.body" keyed with the whsec_ secret. */
function sign(secret, id, timestamp, body) {
  const key = Buffer.from(String(secret).replace(/^whsec_/, ""), "base64");
  return `v1,${crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64")}`;
}

async function defaultPost(url, body, headers) {
  const target = webhookURL(url);
  const addresses = await dns.promises.lookup(target.hostname, { family: 4, all: true });
  if (!addresses.length || addresses.some(({ address }) => !publicIPv4(address))) throw new Error("The webhook's address isn't public.");
  return new Promise((resolve, reject) => {
    const req = https.request(target, {
      method: "POST", agent: false, timeout: TIMEOUT_MS,
      headers: Object.assign({ "content-type": "application/json", "content-length": Buffer.byteLength(body), "user-agent": "FamETC-Assistant/1.0" }, headers),
      lookup(_host, opts, callback) {
        const address = { address: addresses[0].address, family: 4 };
        if (opts && opts.all) callback(null, [address]); else callback(null, address.address, 4);
      },
    }, (res) => { res.resume(); res.on("end", () => resolve({ status: res.statusCode })); res.on("error", reject); });
    req.on("timeout", () => req.destroy(new Error("The webhook didn't answer in time.")));
    req.on("error", reject);
    req.end(body);
  });
}
let post = defaultPost;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let delays = RETRY_DELAYS_MS;

async function push(familyId, userId, event) {
  const fam = family().getFamily(familyId);
  const entry = entryFor(fam, userId);
  if (!entry || !entry.webhook) return { skipped: true };
  const secret = openSecret(entry.webhook.secret);
  if (!secret) return { ok: false, error: "The signing secret can't be read. Paste it again in Settings." };
  const body = JSON.stringify(event);
  const id = `msg_${event.messageId}`;
  let last = null;
  for (const wait of delays) {
    if (wait) await sleep(wait);
    const timestamp = String(Math.floor(Date.now() / 1000));
    try {
      const res = await post(entry.webhook.url, body, { "webhook-id": id, "webhook-timestamp": timestamp, "webhook-signature": sign(secret, id, timestamp, body) });
      last = { at: new Date().toISOString(), ok: res.status >= 200 && res.status < 300, status: res.status };
      if (last.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429)) break;
    } catch (error) {
      last = { at: new Date().toISOString(), ok: false, error: String(error && error.message || error).slice(0, 200) };
    }
  }
  const current = entryFor(family().getFamily(familyId), userId);
  if (current) { current.lastDelivery = last; db.persist(); }
  return last;
}

/**
 * Hand a parent's message to their outside assistant. Returns true when it
 * took the message (the built-in assistant must then stay quiet).
 */
function deliver(fam, scopeKey, message) {
  const userId = ownerFor(fam, scopeKey, message);
  if (!userId) return false;
  const entry = entryFor(fam, userId);
  const event = eventFor(fam, scopeKey, message);
  entry.inbox = (Array.isArray(entry.inbox) ? entry.inbox : []).filter((e) => e.messageId !== message.id).concat(event).slice(-INBOX_MAX);
  db.persist();
  if (entry.webhook) {
    const familyId = fam.id;
    setImmediate(() => {
      push(familyId, userId, event).then((result) => {
        if (result && result.ok === false) {
          const label = APPS[entry.app] || "Your assistant app";
          try { hermes().sendAgentMessage(hermesThreads().scopeFor(userId), `${label} didn't pick up your message (${result.error || `HTTP ${result.status}`}). It's waiting in its inbox; check that ${label} is running, or switch back to the built-in assistant in Settings → Connections.`); } catch (_) { /* best effort */ }
        }
      }).catch(() => {});
    });
  }
  return true;
}

// ---------------------------------------------------------------- MCP tools
/** Messages waiting for this parent's outside assistant. ack drops the ones it has handled. */
function inbox(fam, userId, { ack } = {}) {
  const entry = entryFor(fam, userId);
  if (!entry) return { error: "This parent's assistant seat isn't handed to an outside app. Choose one in FamETC Settings → Connections → Family assistant." };
  const done = new Set(Array.isArray(ack) ? ack.map(String) : []);
  if (done.size) {
    entry.inbox = (entry.inbox || []).filter((e) => !done.has(e.messageId));
    db.persist();
  }
  return { messages: (entry.inbox || []).slice(), pending: (entry.inbox || []).length };
}

/** Post the assistant's answer as Hermes in the parent's own Hermes thread or the family room. */
function reply(fam, userId, { roomId, text, inReplyTo }) {
  const entry = entryFor(fam, userId);
  if (!entry) return { error: "This parent's assistant seat isn't handed to an outside app. Choose one in FamETC Settings → Connections → Family assistant." };
  const room = roomId === "family" ? "family" : "hermes";
  const scopeKey = scopeForRoom(fam, userId, room);
  const body = String(text == null ? "" : text).trim();
  if (!body) return { error: "A reply needs text." };
  if (body.length > TEXT_MAX) return { error: `Keep a reply under ${TEXT_MAX} characters.` };
  if (inReplyTo != null) {
    const original = chat.getMessage(scopeKey, String(inReplyTo));
    if (!original) return { error: "inReplyTo isn't a message in that room." };
  }
  const sent = hermes().sendAgentMessage(scopeKey, body);
  if (!sent || sent.error) return { error: (sent && sent.error) || "Couldn't post the reply." };
  if (inReplyTo != null) {
    entry.inbox = (entry.inbox || []).filter((e) => e.messageId !== String(inReplyTo));
    db.persist();
  }
  return { ok: true, roomId: room, messageId: sent.message.id };
}

module.exports = {
  FIELD, APPS, statusFor, configure, handles, deliver, inbox, reply, sign, webhookURL,
  _test: { setPost(fn) { post = fn || defaultPost; }, setDelays(list) { delays = list || RETRY_DELAYS_MS; }, push },
};
