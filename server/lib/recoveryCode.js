const crypto = require("crypto");

// No 0/O or 1/I/L, which are easy to mix up on paper.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const GROUPS = 5;
const GROUP_SIZE = 5;

function createRecoveryCode() {
  return Array.from({ length: GROUPS }, () =>
    Array.from({ length: GROUP_SIZE }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join("")
  ).join("-");
}

/** Codes are long and random, so a fast hash is enough; passwords need bcrypt. */
function hashRecoveryCode(code) {
  const plain = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return crypto.createHash("sha256").update(plain).digest("hex");
}

module.exports = { createRecoveryCode, hashRecoveryCode };
