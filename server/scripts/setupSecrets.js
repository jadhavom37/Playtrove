/**
 * Puts a random JWT_SECRET in the project's .env file if the current one is
 * missing or weak, creating the file if needed. Never prints any secret.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { checkJwtSecret } = require("../lib/jwtSecret");

const ENV_FILE = path.join(__dirname, "..", "..", ".env");
const randomSecret = () => crypto.randomBytes(48).toString("hex");
const isNew = !fs.existsSync(ENV_FILE);

let text = fs.readFileSync(isNew ? `${ENV_FILE}.example` : ENV_FILE, "utf8");

function setValue(name, value) {
  const line = new RegExp(`^${name}=.*$`, "m");
  text = line.test(text)
    ? text.replace(line, `${name}=${value}`)
    : `${text.trimEnd()}\n${name}=${value}\n`;
}

if (isNew) {
  setValue("POSTGRES_PASSWORD", crypto.randomBytes(24).toString("hex"));
}

try {
  checkJwtSecret(text.match(/^JWT_SECRET=(.*)$/m)?.[1].trim());
  console.log("JWT_SECRET is already strong. Nothing changed.");
} catch {
  setValue("JWT_SECRET", randomSecret());
  fs.writeFileSync(ENV_FILE, text);
  console.log("Saved a new random JWT_SECRET to .env. Everyone will need to log in again.");
}
