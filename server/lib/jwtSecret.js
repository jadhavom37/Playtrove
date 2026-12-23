const MIN_LENGTH = 32;

/** Throws if the login secret is missing, short or one of the example values. */
function checkJwtSecret(secret = process.env.JWT_SECRET || "") {
  if (secret.length < MIN_LENGTH || /change-me|replace-with/i.test(secret)) {
    throw new Error(
      `JWT_SECRET must be a random string of at least ${MIN_LENGTH} characters. ` +
        "Run `node server/scripts/setupSecrets.js` from the project folder to create one."
    );
  }
}

module.exports = { checkJwtSecret };
