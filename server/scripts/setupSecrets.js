/**
 * Fills in any secret that is missing or weak in the project's .env file,
 * creating the file if needed. Never prints any secret.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { checkJwtSecret } = require("../lib/jwtSecret");

const ENV_FILE = path.join(__dirname, "..", "..", ".env");
const randomSecret = (bytes) => crypto.randomBytes(bytes).toString("hex");
const isNew = !fs.existsSync(ENV_FILE);

let text = fs.readFileSync(isNew ? `${ENV_FILE}.example` : ENV_FILE, "utf8");
const saved = [];

const getValue = (name) => text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim() || "";

function setValue(name, value) {
  const line = new RegExp(`^${name}=.*$`, "m");
  text = line.test(text)
    ? text.replace(line, `${name}=${value}`)
    : `${text.trimEnd()}\n${name}=${value}\n`;
  saved.push(name);
}

function isStrongJwtSecret(secret) {
  try {
    checkJwtSecret(secret);
    return true;
  } catch {
    return false;
  }
}

if (isNew) {
  setValue("POSTGRES_PASSWORD", randomSecret(24));
} else if (["", "postgres"].includes(getValue("POSTGRES_PASSWORD"))) {
  // An existing database keeps its old password, so changing only .env would break it.
  console.warn("POSTGRES_PASSWORD is weak. Change it in the database and in .env.");
}
if (!getValue("APP_DB_PASSWORD")) {
  setValue("APP_DB_PASSWORD", randomSecret(24));
}
if (!isStrongJwtSecret(getValue("JWT_SECRET"))) {
  setValue("JWT_SECRET", randomSecret(48));
}

if (saved.length) {
  fs.writeFileSync(ENV_FILE, text);
  console.log(`Saved new random values to .env: ${saved.join(", ")}`);
} else {
  console.log("All secrets are already set. Nothing changed.");
}
