import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldProblem } from "../src/lib/formCheck.js";

test("fields say what's wrong with them", () => {
  const check = (value, minLength = -1) => fieldProblem({ value, required: true, minLength }, "username");
  assert.equal(check("   "), "Enter your username.");
  assert.equal(check("ab", 3), "Use at least 3 characters.");
  assert.equal(check("abc", 3), "");
  assert.equal(check("a"), "");
});
