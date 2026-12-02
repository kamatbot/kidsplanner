"use strict";
/**
 * OAuth 2.1 authorization server for the FamETC MCP connector
 * (docs/MCP-CONNECTOR.md). Ported from the RetireOdds connector.
 *
 * A client (Claude, Claude Code, Cuety or any MCP client) discovers this
 * server from the protected-resource metadata (RFC 9728), registers itself
 * dynamically (RFC 7591), sends the parent through /mcp/oauth/authorize with
 * PKCE (S256 only), and exchanges the code for a 1-hour bearer token plus a
 * rotating refresh token.
 *
 * Every OAuth path lives under /mcp/oauth/* so it never collides with the
 * PathOdds OIDC provider at /oauth/*.
 *
 * Security properties this module is responsible for:
 *   - Only hashes of codes, tokens and client secrets are stored.
 *   - Codes are single-use, bound to client + redirect URI + PKCE challenge,
 *     and expire after 10 minutes. Refresh tokens rotate on every use, and
 *     presenting a rotated-out refresh token ends the whole connection.
 *   - Parents only: the grant is bound to one parent and one family, and is
 *     re-checked on every request (still a parent, still in that family).
 *   - Every grant is pinned to the parent's session generation, so signing
 *     out (which bumps it) also disconnects every connector.
 *   - Redirect URIs must be https, or http on a loopback host (Claude Code).
 *
 * State lives in the datastore root meta bag (store.metaGet/metaSet), so
 * connecting an app never bumps a family's data revision.
 */
const crypto = require("crypto");

const META_KEY = "mcpOAuth";
const SCOPE_READ = "family:read";
const SCOPE_WRITE = "family:write";
const SCOPES = [SCOPE_READ, SCOPE_WRITE];
const CODE_TTL_MS = 10 * 60 * 1000;
const ACCESS_TTL_MS = 60 * 60 * 1000;
const REFRESH_TTL_MS = 60 * 24 * 60 * 60 * 1000;
const CONSENT_TTL_MS = 15 * 60 * 1000;
const UNUSED_CLIENT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RETIRED_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_CLIENTS = 2000;
const MAX_GRANTS_PER_USER = 25;
const MAX_REDIRECT_URIS = 10;
const LAST_USED_RESOLUTION_MS = 10 * 60 * 1000;
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

class OAuthError extends Error {
  constructor(code, description, status = 400) {
    super(description);
    this.code = code;
    this.status = status;
  }
}

const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const randomToken = (prefix) => `${prefix}${crypto.randomBytes(32).toString("base64url")}`;
const b64urlSha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("base64url");

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function text(value, max) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}

function normalizeScope(scope) {
  const parts = String(scope || "").split(/\s+/).filter((s) => SCOPES.includes(s));
  const set = new Set([SCOPE_READ, ...parts]);
  return SCOPES.filter((s) => set.has(s)).join(" ");
}
function hasScope(grantOrScope, scope) {
  const value = typeof grantOrScope === "string" ? grantOrScope : grantOrScope && grantOrScope.scope;
  return String(value || "").split(/\s+/).includes(scope);
}

// ---------- persisted state ----------

function load(store) {
  const raw = store.metaGet(META_KEY);
  const s = raw && typeof raw === "object" ? raw : {};
  for (const key of ["clients", "codes", "tokens", "grants", "retired", "idem"]) {
    if (!s[key] || typeof s[key] !== "object" || Array.isArray(s[key])) s[key] = {};
  }
  return s;
}

function prune(s, now) {
  for (const [k, v] of Object.entries(s.codes)) if (!v || v.exp <= now) delete s.codes[k];
  for (const [k, v] of Object.entries(s.tokens)) if (!v || v.exp <= now || !s.grants[v.grantId]) delete s.tokens[k];
  for (const [k, v] of Object.entries(s.retired)) if (!v || v.exp <= now || !s.grants[v.grantId]) delete s.retired[k];
  for (const [k, v] of Object.entries(s.idem)) if (!v || v.exp <= now || !s.grants[v.grantId]) delete s.idem[k];
  const liveClients = new Set(Object.values(s.grants).map((g) => g.clientId));
  for (const [id, c] of Object.entries(s.clients)) {
    if (!liveClients.has(id) && now - (c.createdAt || 0) > UNUSED_CLIENT_TTL_MS) delete s.clients[id];
  }
}

function save(store, s, now = Date.now()) {
  prune(s, now);
  store.metaSet(META_KEY, s);
}

// ---------- dynamic client registration (RFC 7591) ----------

function validRedirectUri(raw) {
  if (typeof raw !== "string" || raw.length > 512) return false;
  let url;
  try { url = new URL(raw); } catch (_) { return false; }
  if (url.hash || url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && LOOPBACK.has(url.hostname);
}

function registerClient(store, body, now = Date.now()) {
  const b = body && typeof body === "object" ? body : {};
  const uris = Array.isArray(b.redirect_uris) ? b.redirect_uris : [];
  if (!uris.length || uris.length > MAX_REDIRECT_URIS || !uris.every(validRedirectUri)) {
    throw new OAuthError("invalid_redirect_uri", "redirect_uris must be 1-10 https URLs (or http on localhost).");
  }
  const grantTypes = Array.isArray(b.grant_types) ? b.grant_types : ["authorization_code", "refresh_token"];
  if (!grantTypes.includes("authorization_code") || grantTypes.some((g) => g !== "authorization_code" && g !== "refresh_token")) {
    throw new OAuthError("invalid_client_metadata", "Only authorization_code and refresh_token grants are supported.");
  }
  if (Array.isArray(b.response_types) && b.response_types.some((r) => r !== "code")) {
    throw new OAuthError("invalid_client_metadata", "Only the code response type is supported.");
  }
  const method = b.token_endpoint_auth_method || "none";
  if (!["none", "client_secret_post", "client_secret_basic"].includes(method)) {
    throw new OAuthError("invalid_client_metadata", "Unsupported token_endpoint_auth_method.");
  }
  const s = load(store);
  prune(s, now);
  if (Object.keys(s.clients).length >= MAX_CLIENTS) throw new OAuthError("temporarily_unavailable", "Client registration is temporarily unavailable.", 503);
  const clientId = `famc_${crypto.randomBytes(16).toString("hex")}`;
  const secret = method === "none" ? null : randomToken("famcs_");
  const client = {
    clientName: text(b.client_name, 80) || "MCP client",
    redirectUris: uris.slice(),
    authMethod: method,
    secretHash: secret ? sha256(secret) : null,
    createdAt: now,
  };
  s.clients[clientId] = client;
  save(store, s, now);
  const out = {
    client_id: clientId,
    client_id_issued_at: Math.floor(now / 1000),
    client_name: client.clientName,
    redirect_uris: client.redirectUris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: method,
    scope: SCOPES.join(" "),
  };
  if (secret) { out.client_secret = secret; out.client_secret_expires_at = 0; }
  return out;
}

function getClient(store, clientId) {
  if (typeof clientId !== "string" || !clientId) return null;
  return load(store).clients[clientId] || null;
}

// ---------- authorization request ----------

// Validates the parts of an authorize request that decide whether we may
// redirect back at all. Problems with these render an error page; problems
// after this point are reported to the client via the redirect.
function resolveAuthorizeClient(store, q) {
  const client = getClient(store, q.client_id);
  if (!client) throw new OAuthError("invalid_client", "Unknown app. Remove the FamETC connector in your app and add it again.");
  const redirectUri = typeof q.redirect_uri === "string" ? q.redirect_uri : "";
  if (!client.redirectUris.includes(redirectUri)) throw new OAuthError("invalid_request", "redirect_uri does not match the registered app.");
  return { client, redirectUri };
}

function normalizeAuthorizeRequest(q, expectedResource) {
  if (q.response_type !== "code") throw new OAuthError("unsupported_response_type", "response_type must be code.");
  const challenge = typeof q.code_challenge === "string" ? q.code_challenge : "";
  if (q.code_challenge_method !== "S256" || !/^[A-Za-z0-9_-]{43,128}$/.test(challenge)) {
    throw new OAuthError("invalid_request", "PKCE with code_challenge_method=S256 is required.");
  }
  const resource = typeof q.resource === "string" && q.resource ? q.resource : null;
  if (resource && expectedResource && resource.replace(/\/+$/, "") !== expectedResource) {
    throw new OAuthError("invalid_target", "Unknown resource.");
  }
  return {
    clientId: q.client_id,
    redirectUri: q.redirect_uri,
    codeChallenge: challenge,
    state: typeof q.state === "string" ? q.state.slice(0, 1024) : "",
    requestedScope: normalizeScope(q.scope),
    resource: expectedResource || resource,
  };
}

function requestHash(r) {
  return sha256(JSON.stringify([r.clientId, r.redirectUri, r.codeChallenge, r.state, r.resource]));
}

function beginConsent(session, request, now = Date.now()) {
  const token = crypto.randomBytes(24).toString("base64url");
  session.mcpConsent = { tokenHash: sha256(token), requestHash: requestHash(request), exp: now + CONSENT_TTL_MS };
  return token;
}

function consumeConsent(session, request, token, now = Date.now()) {
  const pending = session && session.mcpConsent;
  if (session) session.mcpConsent = null;
  if (!pending || pending.exp <= now || !safeEqual(pending.tokenHash, sha256(token || ""))
    || pending.requestHash !== requestHash(request)) {
    throw new OAuthError("access_denied", "This approval page expired. Start connecting FamETC again from your app.", 400);
  }
}

// `grant` is { userId, familyId, scope } decided on the consent page.
function issueCode(store, grant, request, now = Date.now()) {
  if (!grant || !grant.userId || !grant.familyId) throw new OAuthError("access_denied", "Only a parent in a family can connect FamETC.", 403);
  const s = load(store);
  const code = randomToken("fama_");
  s.codes[sha256(code)] = {
    userId: grant.userId,
    familyId: grant.familyId,
    clientId: request.clientId,
    redirectUri: request.redirectUri,
    codeChallenge: request.codeChallenge,
    scope: normalizeScope(grant.scope),
    resource: request.resource,
    exp: now + CODE_TTL_MS,
  };
  save(store, s, now);
  return code;
}

// ---------- token endpoint ----------

function authenticateClient(store, body, authHeader) {
  let clientId = typeof body.client_id === "string" ? body.client_id : "";
  let secret = typeof body.client_secret === "string" ? body.client_secret : "";
  const basic = /^Basic\s+(.+)$/i.exec(authHeader || "");
  if (basic) {
    const decoded = Buffer.from(basic[1], "base64").toString("utf8");
    const idx = decoded.indexOf(":");
    if (idx > 0) {
      try {
        clientId = decodeURIComponent(decoded.slice(0, idx));
        secret = decodeURIComponent(decoded.slice(idx + 1));
      } catch (_) {
        throw new OAuthError("invalid_client", "Client authentication failed.", 401);
      }
    }
  }
  const client = getClient(store, clientId);
  if (!client) throw new OAuthError("invalid_client", "Unknown client.", 401);
  if (client.secretHash && !safeEqual(client.secretHash, sha256(secret))) {
    throw new OAuthError("invalid_client", "Client authentication failed.", 401);
  }
  return { clientId, client };
}

function mintTokens(s, grantId, now) {
  const access = randomToken("famat_");
  const refresh = randomToken("famrt_");
  s.tokens[sha256(access)] = { type: "access", grantId, exp: now + ACCESS_TTL_MS };
  s.tokens[sha256(refresh)] = { type: "refresh", grantId, exp: now + REFRESH_TTL_MS };
  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: Math.floor(ACCESS_TTL_MS / 1000),
    refresh_token: refresh,
    scope: s.grants[grantId].scope,
  };
}

function sessionVersionOf(store, user) {
  const n = store.sessionGeneration(user);
  return Number.isSafeInteger(n) ? n : 0;
}

// Parent role + membership, checked at every use. Injected so this module
// stays free of the family/role modules (tests pass their own).
function parentInFamily(deps, user, familyId) {
  if (!user || user.deletionState) return false;
  const role = (user.data && user.data.profile && user.data.profile.role) || "parent";
  if (role !== "parent") return false;
  const fam = deps.getFamily(familyId);
  return !!(fam && Array.isArray(fam.parentIds) && fam.parentIds.includes(user.id));
}

function exchangeToken(store, body, authHeader, deps, now = Date.now()) {
  const b = body && typeof body === "object" ? body : {};
  const { clientId, client } = authenticateClient(store, b, authHeader);
  const s = load(store);
  prune(s, now);

  if (b.grant_type === "authorization_code") {
    const key = sha256(b.code || "");
    const code = s.codes[key];
    delete s.codes[key]; // single use, even on failure
    if (!code || code.clientId !== clientId || code.redirectUri !== b.redirect_uri) {
      save(store, s, now);
      throw new OAuthError("invalid_grant", "Authorization code is invalid or expired.");
    }
    const verifier = typeof b.code_verifier === "string" ? b.code_verifier : "";
    if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || !safeEqual(b64urlSha256(verifier), code.codeChallenge)) {
      save(store, s, now);
      throw new OAuthError("invalid_grant", "PKCE verification failed.");
    }
    const user = deps.getUser(code.userId);
    if (!parentInFamily(deps, user, code.familyId)) {
      save(store, s, now);
      throw new OAuthError("invalid_grant", "Account is unavailable.");
    }
    const userGrants = Object.entries(s.grants).filter(([, g]) => g.userId === user.id)
      .sort((a, c) => (a[1].createdAt || 0) - (c[1].createdAt || 0));
    while (userGrants.length >= MAX_GRANTS_PER_USER) revokeGrantIn(s, userGrants.shift()[0]);
    const grantId = `famg_${crypto.randomBytes(12).toString("hex")}`;
    s.grants[grantId] = {
      userId: user.id,
      familyId: code.familyId,
      clientId,
      clientName: client.clientName,
      scope: code.scope,
      resource: code.resource,
      sessionVersion: sessionVersionOf(store, user),
      createdAt: now,
      lastUsedAt: now,
    };
    const out = mintTokens(s, grantId, now);
    save(store, s, now);
    return out;
  }

  if (b.grant_type === "refresh_token") {
    const key = sha256(b.refresh_token || "");
    const token = s.tokens[key];
    if (!token) {
      // A refresh token that was already rotated out is being replayed: either
      // the client or an attacker holds a stolen copy. End the connection.
      const retired = s.retired[key];
      if (retired && s.grants[retired.grantId]) {
        revokeGrantIn(s, retired.grantId);
        save(store, s, now);
      }
      throw new OAuthError("invalid_grant", "Refresh token is invalid or expired.");
    }
    const grant = s.grants[token.grantId];
    if (token.type !== "refresh" || !grant || grant.clientId !== clientId) {
      throw new OAuthError("invalid_grant", "Refresh token is invalid or expired.");
    }
    delete s.tokens[key]; // rotate
    s.retired[key] = { grantId: token.grantId, exp: now + RETIRED_REFRESH_TTL_MS };
    const user = deps.getUser(grant.userId);
    if (!parentInFamily(deps, user, grant.familyId) || sessionVersionOf(store, user) !== grant.sessionVersion) {
      revokeGrantIn(s, token.grantId);
      save(store, s, now);
      throw new OAuthError("invalid_grant", "This connection was signed out. Connect FamETC again in your app.");
    }
    const out = mintTokens(s, token.grantId, now);
    save(store, s, now);
    return out;
  }

  throw new OAuthError("unsupported_grant_type", "grant_type must be authorization_code or refresh_token.");
}

function revokeGrantIn(s, grantId) {
  delete s.grants[grantId];
  for (const [k, v] of Object.entries(s.tokens)) if (v.grantId === grantId) delete s.tokens[k];
  for (const [k, v] of Object.entries(s.retired)) if (v.grantId === grantId) delete s.retired[k];
  for (const [k, v] of Object.entries(s.idem)) if (v.grantId === grantId) delete s.idem[k];
}

// RFC 7009: always succeeds from the client's point of view. Revoking either
// token of a pair ends the whole connection.
function revokeToken(store, token, now = Date.now()) {
  const s = load(store);
  const rec = s.tokens[sha256(token || "")];
  if (rec) { revokeGrantIn(s, rec.grantId); save(store, s, now); }
}

// ---------- resource-server side ----------

// Returns { user, family, grantId, grant } for a valid bearer token, or null.
function verifyAccessToken(store, token, deps, now = Date.now()) {
  if (typeof token !== "string" || !token.startsWith("famat_")) return null;
  const s = load(store);
  const rec = s.tokens[sha256(token)];
  if (!rec || rec.type !== "access" || rec.exp <= now) return null;
  const grant = s.grants[rec.grantId];
  if (!grant) return null;
  const user = deps.getUser(grant.userId);
  if (!user || sessionVersionOf(store, user) !== grant.sessionVersion) return null;
  if (!parentInFamily(deps, user, grant.familyId)) return null;
  if (now - (grant.lastUsedAt || 0) > LAST_USED_RESOLUTION_MS) {
    grant.lastUsedAt = now;
    save(store, s, now);
  }
  return { user, family: deps.getFamily(grant.familyId), grantId: rec.grantId, grant: Object.assign({}, grant) };
}

function listConnections(store, userId) {
  const s = load(store);
  return Object.entries(s.grants)
    .filter(([, g]) => g.userId === userId)
    .map(([id, g]) => ({
      id,
      clientName: g.clientName,
      scope: g.scope,
      canWrite: hasScope(g, SCOPE_WRITE),
      connectedAt: new Date(g.createdAt).toISOString(),
      lastUsedAt: g.lastUsedAt ? new Date(g.lastUsedAt).toISOString() : null,
    }))
    .sort((a, b) => b.connectedAt.localeCompare(a.connectedAt));
}

function revokeConnection(store, userId, grantId) {
  const s = load(store);
  const grant = s.grants[grantId];
  if (!grant || grant.userId !== userId) return false;
  revokeGrantIn(s, grantId);
  save(store, s);
  return true;
}

// ---------- idempotency for write tools ----------
const IDEM_TTL_MS = 24 * 60 * 60 * 1000;
function idemKey(grantId, key) { return sha256(`${grantId}|${key}`); }
function idempotentGet(store, grantId, key) {
  const rec = load(store).idem[idemKey(grantId, key)];
  return rec && rec.exp > Date.now() ? rec : null;
}
function idempotentPut(store, grantId, key, argsHash, result, now = Date.now()) {
  const s = load(store);
  if (!s.grants[grantId]) return;
  s.idem[idemKey(grantId, key)] = { grantId, argsHash, result, exp: now + IDEM_TTL_MS };
  save(store, s, now);
}

// ---------- discovery ----------

function authorizationServerMetadata(origin) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/mcp/oauth/authorize`,
    token_endpoint: `${origin}/mcp/oauth/token`,
    registration_endpoint: `${origin}/mcp/oauth/register`,
    revocation_endpoint: `${origin}/mcp/oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    scopes_supported: SCOPES.slice(),
    authorization_response_iss_parameter_supported: true,
    service_documentation: `${origin}/help`,
  };
}

function protectedResourceMetadata(origin) {
  return {
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    scopes_supported: SCOPES.slice(),
    bearer_methods_supported: ["header"],
    resource_name: "FamETC",
  };
}

module.exports = {
  META_KEY, SCOPE_READ, SCOPE_WRITE, SCOPES, OAuthError,
  CODE_TTL_MS, ACCESS_TTL_MS, REFRESH_TTL_MS,
  validRedirectUri, registerClient, getClient, normalizeScope, hasScope,
  resolveAuthorizeClient, normalizeAuthorizeRequest, beginConsent, consumeConsent, issueCode,
  exchangeToken, revokeToken, verifyAccessToken, listConnections, revokeConnection,
  idempotentGet, idempotentPut,
  authorizationServerMetadata, protectedResourceMetadata,
};
