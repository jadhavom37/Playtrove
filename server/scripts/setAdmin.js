/**
 * Lets an account review reported reviews, or takes that away again:
 *   npm run admin -- "Username"
 *   npm run admin -- "Username" --remove
 */
require("dotenv").config();
const { pool } = require("../db");

async function main() {
  const args = process.argv.slice(2);
  const remove = args.includes("--remove");
  const username = args.find((arg) => arg !== "--remove");
  if (!username) {
    throw new Error('Name an account: npm run admin -- "Username"');
  }
  const result = await pool.query("UPDATE users SET is_admin = $1 WHERE username = $2", [
    !remove,
    username,
  ]);
  if (!result.rowCount) {
    throw new Error(`There is no account called "${username}". Capital letters matter.`);
  }
  console.log(`${username} ${remove ? "is no longer" : "is now"} a moderator.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
