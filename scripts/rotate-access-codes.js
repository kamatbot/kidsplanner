"use strict";
/**
 * Writes a new SIGNUP_INVITE_CODE and FAM_APP_REVIEW_CODE to the local .env and
 * prints them. They take effect on the next deploy (or local restart). Put the
 * App Review code in App Store Connect at the same time.
 *
 *   node scripts/rotate-access-codes.js [path-to-env-file]
 */
const fs = require("fs");
const path = require("path");
const { generatePlaintextCode } = require("../lib/backup-codes");

const file = process.argv[2] || path.join(__dirname, "..", ".env");
const codes = {
  SIGNUP_INVITE_CODE: generatePlaintextCode().toLowerCase(),
  FAM_APP_REVIEW_CODE: generatePlaintextCode(),
};

// A missing .env is an error: creating one here could hide that this is the
// wrong checkout, and pack-deploy.sh would then ship it without the real keys.
const kept = fs
  .readFileSync(file, "utf8")
  .split("\n")
  .filter((line) => !/^\s*(?:export\s+)?(SIGNUP_INVITE_CODE|FAM_APP_REVIEW_CODE)\s*=/.test(line));
while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
const added = Object.entries(codes).map(([key, value]) => `${key}=${value}`);
fs.writeFileSync(file, [...kept, ...added, ""].join("\n"));

console.log(`Updated ${file}`);
console.log(`Family invite code: ${codes.SIGNUP_INVITE_CODE}`);
console.log(`App Review code:    ${codes.FAM_APP_REVIEW_CODE}`);
