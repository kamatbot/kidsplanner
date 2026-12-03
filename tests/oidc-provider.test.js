"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const oidc = require("../lib/oidc-provider");

test("FamETC signs PathOdds ID tokens with the published Ed25519 key", () => {
  const previousKey = process.env.OIDC_SIGNING_PRIVATE_KEY;
  const { privateKey } = crypto.generateKeyPairSync("ed25519");
  process.env.OIDC_SIGNING_PRIVATE_KEY = privateKey.export({ format: "pem", type: "pkcs8" }).toString();
  try {
    const token = oidc.signIdToken({ iss: "https://www.fametc.com", sub: "pws_test", aud: "pathodds", exp: 9999999999 });
    const [headerPart, payloadPart, signaturePart] = token.split(".");
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    assert.equal(header.alg, "EdDSA");
    assert.equal(header.kid, "fametc-2026-01");
    const jwk = oidc.publicJwk();
    const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
    assert.equal(
      crypto.verify(null, Buffer.from(`${headerPart}.${payloadPart}`), publicKey, Buffer.from(signaturePart, "base64url")),
      true
    );
  } finally {
    if (previousKey === undefined) delete process.env.OIDC_SIGNING_PRIVATE_KEY; else process.env.OIDC_SIGNING_PRIVATE_KEY = previousKey;
  }
});

test("FamETC accepts base64-encoded PEM and DER PKCS#8 Ed25519 signing keys", () => {
  const previousKey = process.env.OIDC_SIGNING_PRIVATE_KEY;
  const { privateKey } = crypto.generateKeyPairSync("ed25519");
  const pem = privateKey.export({ format: "pem", type: "pkcs8" });
  const der = privateKey.export({ format: "der", type: "pkcs8" });
  try {
    for (const value of [Buffer.from(pem).toString("base64"), Buffer.from(der).toString("base64")]) {
      process.env.OIDC_SIGNING_PRIVATE_KEY = value;
      const token = oidc.signIdToken({ iss: "https://www.fametc.com", sub: "pws_test", aud: "pathodds", exp: 9999999999 });
      const [headerPart, payloadPart, signaturePart] = token.split(".");
      const jwk = oidc.publicJwk();
      assert.equal(
        crypto.verify(null, Buffer.from(`${headerPart}.${payloadPart}`), crypto.createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(signaturePart, "base64url")),
        true
      );
    }
  } finally {
    if (previousKey === undefined) delete process.env.OIDC_SIGNING_PRIVATE_KEY; else process.env.OIDC_SIGNING_PRIVATE_KEY = previousKey;
  }
});

test("S256 helper matches the OAuth PKCE definition", () => {
  const verifier = "v".repeat(43);
  assert.equal(oidc.sha256(verifier), crypto.createHash("sha256").update(verifier).digest("base64url"));
});

test("FamETC prepublishes the ML-DSA key and switches token signing only after opt-in", (t) => {
  const envNames = [
    "PATHODDS_INTEGRATION_ENABLED", "OIDC_PAIRWISE_SUBJECT_KEY", "OIDC_SIGNING_PRIVATE_KEY",
    "OIDC_ML_DSA_65_SIGNING_PRIVATE_KEY", "OIDC_ID_TOKEN_SIGNING_ALG",
  ];
  const previousEnv = envNames.map(name => [name, process.env[name]]);
  t.after(() => {
    for (const [name, value] of previousEnv) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  });
  process.env.PATHODDS_INTEGRATION_ENABLED = "true";
  process.env.OIDC_PAIRWISE_SUBJECT_KEY = "s".repeat(32);
  process.env.OIDC_SIGNING_PRIVATE_KEY = crypto.generateKeyPairSync("ed25519").privateKey.export({ format: "pem", type: "pkcs8" });
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ml-dsa-65");
  process.env.OIDC_ML_DSA_65_SIGNING_PRIVATE_KEY = privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
  delete process.env.OIDC_ID_TOKEN_SIGNING_ALG;

  const routes = new Map();
  oidc.mount({ get: (path, handler) => routes.set(path, handler), post() {} }, {});
  function read(path) {
    const response = { statusCode: 200 };
    routes.get(path)({}, {
      set() {},
      status(code) { response.statusCode = code; return this; },
      json(body) { response.body = body; },
    });
    return response;
  }

  const edJwk = oidc.publicJwk();
  const { alg, kty, pub } = publicKey.export({ format: "jwk" });
  const mlJwk = { alg, kty, pub, kid: oidc.sha256(JSON.stringify({ alg, kty, pub })), use: "sig" };
  const keys = [edJwk, mlJwk];
  assert.deepEqual(read("/.well-known/jwks.json").body, { keys });

  for (const key of keys) {
    const discovery = read("/.well-known/openid-configuration").body;
    assert.deepEqual(discovery.id_token_signing_alg_values_supported, [key.alg]);
    assert.deepEqual(read("/.well-known/jwks.json").body, { keys });
    const [header, payload, signature] = oidc.signIdToken({ sub: "pws_test" }).split(".");
    assert.deepEqual(JSON.parse(Buffer.from(header, "base64url")), { alg: key.alg, kid: key.kid, typ: "JWT" });
    const verifyKey = crypto.createPublicKey({ key, format: "jwk" });
    assert.ok(crypto.verify(null, Buffer.from(`${header}.${payload}`), verifyKey, Buffer.from(signature, "base64url")));
    process.env.OIDC_ID_TOKEN_SIGNING_ALG = "ML-DSA-65";
  }

  process.env.OIDC_ML_DSA_65_SIGNING_PRIVATE_KEY = process.env.OIDC_SIGNING_PRIVATE_KEY;
  assert.equal(oidc.enabled(), false);
  assert.equal(read("/.well-known/jwks.json").statusCode, 503);
  assert.throws(() => oidc.signIdToken({ sub: "pws_test" }), /must contain a ml-dsa-65 key/);
});
