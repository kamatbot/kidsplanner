"use strict";
/**
 * The Fam ETC invite code.
 *
 * The code does not gate account creation; it gates creating a family (at
 * signup or in POST /api/family). One chokepoint so every check behaves the
 * same:
 *
 *   - The code is SIGNUP_INVITE_CODE. It has no default, because this
 *     repository is public: when it is unset, no code is accepted and nobody
 *     can create a family. scripts/pack-deploy.sh refuses to pack without it.
 *
 * Environment is read per call so a deploy-time change or a test toggle takes
 * effect without re-requiring modules. Comparison is case-insensitive,
 * whitespace-trimmed and constant-time.
 */
const crypto = require("crypto");

function normalize(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

// The accepted code, or "" when none is configured (nothing matches).
function configuredCode() {
  return normalize(process.env.SIGNUP_INVITE_CODE);
}

function isValid(code) {
  const expected = configuredCode();
  const given = normalize(code);
  if (!expected || !given) return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = { isValid, configuredCode, normalize };
