const MIN_LENGTH = 8;
// bcrypt ignores everything after 72 bytes.
const MAX_BYTES = 72;
const COMMON = new Set(
  `password password1 password12 password123 passw0rd p@ssword p@ssw0rd 12345678 123456789
  1234567890 87654321 11111111 00000000 88888888 abcd1234 abc12345 1q2w3e4r 1qaz2wsx qwerty12
  qwerty123 qwertyuiop asdfghjkl iloveyou sunshine princess football baseball superman starwars
  welcome1 trustno1 letmein1 whatever computer minecraft fortnite valorant pokemon1`.split(/\s+/)
);

/** Returns what is wrong with a new password, or "". */
function passwordProblem(password, username) {
  if (password.length < MIN_LENGTH) {
    return `Password must be at least ${MIN_LENGTH} characters`;
  }
  if (Buffer.byteLength(password) > MAX_BYTES) {
    return `Password can be up to ${MAX_BYTES} characters`;
  }
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || lower === username.toLowerCase() || new Set(lower).size < 3) {
    return "That password is too easy to guess. Try a few words in a row.";
  }
  return "";
}

module.exports = { passwordProblem };
