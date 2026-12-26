/** What's wrong with a field, in words, or "" when it's fine. */
export function fieldProblem({ value, required, minLength }, name) {
  const length = value.trim().length;
  if (required && !length) {
    return `Enter your ${name}.`;
  }
  if (length && length < minLength) {
    return `Use at least ${minLength} characters.`;
  }
  return "";
}

/** Makes every field show its own problem, and goes to the first. True when all are fine. */
export function checkForm(form) {
  if (form.checkValidity()) {
    return true;
  }
  form.querySelector(":invalid").focus();
  return false;
}
