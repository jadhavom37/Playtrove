/**
 * Starts the real server against an empty test database and uses it over HTTP.
 * Needs TEST_DATABASE_URL. Everything in that database is deleted, so its name
 * has to contain "test".
 */
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const path = require("node:path");
const { after, before, test } = require("node:test");
const { Pool } = require("pg");

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.includes("test")) {
  throw new Error('Set TEST_DATABASE_URL to a database whose name contains "test".');
}

const { visitorKey } = require("../lib/visitorKey");

const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}`;
const pool = new Pool({ connectionString: url, application_name: "tests", max: 1 });
const password = `Pass-${crypto.randomUUID()}`;
let server;
let visitor = 0;

/** Every call comes from its own address unless `ip` is given, because of the limits. */
async function call(method, route, { body, cookie, ip, headers } = {}) {
  visitor += 1;
  const response = await fetch(BASE + route, {
    method,
    headers: {
      "X-Forwarded-For": ip || `10.0.${visitor >> 8}.${visitor & 255}`,
      ...(body && { "Content-Type": "application/json" }),
      ...(cookie && { Cookie: cookie }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    data: text ? JSON.parse(text) : null,
    cookie: (response.headers.get("set-cookie") || "").split(";")[0],
  };
}

async function signUp(username) {
  const result = await call("POST", "/api/auth/register", { body: { username, password } });
  assert.equal(result.status, 201);
  return { ...result.data.user, cookie: result.cookie, code: result.data.recovery_code };
}

const review = (user, game_id, extra) =>
  call("POST", "/api/reviews", {
    cookie: user.cookie,
    body: { game_id, rating: 8, review_text: "Good fun", ...extra },
  });

before(async () => {
  await pool.query("DROP SCHEMA public CASCADE");
  await pool.query("CREATE SCHEMA public");
  server = spawn(process.execPath, [path.join(__dirname, "..", "index.js")], {
    env: {
      ...process.env,
      DATABASE_URL: url,
      PORT: String(PORT),
      JWT_SECRET: crypto.randomBytes(48).toString("hex"),
      TRUST_PROXY: "1",
      CLIENT_URL: "http://localhost:3000",
      STATIC_DIR: "",
      ALERT_WEBHOOK_URL: "",
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 100; i += 1) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) {
        return;
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("The server didn't start");
});

after(async () => {
  server?.kill();
  await pool.end();
});

test("an empty database gets the whole catalogue", async () => {
  const { data } = await call("GET", "/api/games");
  assert.equal(data.total, require("../data/catalog.json").length);
  assert.equal(data.games.length, 24);
});

test("search treats SQL and wildcards as plain text", async () => {
  for (const q of ["' OR 1=1--", "%", "_"]) {
    const { status, data } = await call("GET", `/api/games?q=${encodeURIComponent(q)}`);
    assert.equal(status, 200);
    assert.ok(data.total < 50, `${q} matched ${data.total}`);
  }
  assert.equal((await call("GET", "/api/games?q=%00")).status, 400);
});

test("signing up ignores roles sent by the browser", async () => {
  const result = await call("POST", "/api/auth/register", {
    body: { username: "sneaky", password, is_admin: true, role: "admin", id: 1 },
  });
  assert.equal(result.data.user.is_admin, false);
  assert.equal((await call("GET", "/api/moderation", { cookie: result.cookie })).status, 404);
});

test("lookalike and unsafe usernames are refused", async () => {
  await signUp("alice");
  for (const [username, status] of [
    ["Alice", 409],
    ["\u0430lice", 400],
    ["\uFF41lice", 409],
    ["<b>bob</b>", 400],
  ]) {
    const result = await call("POST", "/api/auth/register", { body: { username, password } });
    assert.equal(result.status, status, username);
  }
});

test("five wrong passwords block that visitor, even with the right one", async () => {
  await signUp("target");
  const login = (guess) =>
    call("POST", "/api/auth/login", { ip: "10.9.9.9", body: { username: "target", password: guess } });
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await login("wrong-password")).status, 401);
  }
  assert.equal((await login(password)).status, 429);
});

test("logging out ends the session everywhere", async () => {
  const user = await signUp("leaver");
  assert.equal((await call("GET", "/api/library", { cookie: user.cookie })).status, 200);
  await call("POST", "/api/auth/logout", { cookie: user.cookie });
  assert.equal((await call("GET", "/api/library", { cookie: user.cookie })).status, 401);
});

test("people can only change their own reviews", async () => {
  const [owner, other] = [await signUp("owner"), await signUp("other")];
  const { status, data } = await review(owner, 1, { user_id: other.id, username: "Fake" });
  assert.equal(status, 201);
  assert.equal(data.username, "owner");
  assert.equal((await review(owner, 1)).status, 409);
  const route = `/api/reviews/${data.id}`;
  const body = { rating: 1, review_text: "Changed" };
  assert.equal((await call("PUT", route, { cookie: other.cookie, body })).status, 404);
  assert.equal((await call("DELETE", route, { cookie: other.cookie })).status, 404);
  assert.equal((await call("PUT", route, { cookie: owner.cookie, body })).status, 200);
  assert.equal((await review(owner, 2, { rating: -1 })).status, 400);
});

test("changes sent from another site are refused", async () => {
  const user = await signUp("careful");
  const result = await call("PUT", "/api/library/1", {
    cookie: user.cookie,
    headers: { Origin: "https://evil.example" },
  });
  assert.equal(result.status, 403);
});

test("a recovery code sets a new password once and ends old sessions", async () => {
  const user = await signUp("forgetful");
  const changed = `New-${crypto.randomUUID()}`;
  const recover = (code, username = "forgetful") =>
    call("POST", "/api/auth/recover", { body: { username, code, password: changed } });

  assert.equal((await recover("AAAAA-AAAAA-AAAAA-AAAAA-AAAAA")).status, 401);
  assert.equal((await recover(user.code, "alice")).status, 401);
  // Two at once: only one can win.
  const both = await Promise.all([recover(user.code.toLowerCase()), recover(user.code)]);
  assert.deepEqual(both.map((result) => result.status).sort(), [200, 401]);
  const won = both.find((result) => result.status === 200);
  assert.notEqual(won.data.recovery_code, user.code);
  assert.equal((await call("GET", "/api/library", { cookie: user.cookie })).status, 401);
  assert.equal((await call("GET", "/api/library", { cookie: won.cookie })).status, 200);
  const login = (secret) =>
    call("POST", "/api/auth/login", { body: { username: "forgetful", password: secret } });
  assert.equal((await login(password)).status, 401);
  assert.equal((await login(changed)).status, 200);
});

test("guessing recovery codes is limited", async () => {
  const statuses = [];
  for (let i = 0; i < 11; i += 1) {
    const body = { username: "alice", code: `GUESS-${i}`, password };
    statuses.push((await call("POST", "/api/auth/recover", { ip: "10.8.8.8", body })).status);
  }
  assert.deepEqual([...new Set(statuses.slice(0, 10))], [401]);
  assert.equal(statuses[10], 429);
});

test("a new recovery code needs the password and replaces the old one", async () => {
  const user = await signUp("renewer");
  const ask = (secret) =>
    call("POST", "/api/auth/recovery-code", { cookie: user.cookie, body: { password: secret } });
  assert.equal((await ask("wrong-password")).status, 401);
  const { status, data } = await ask(password);
  assert.equal(status, 200);
  const recover = (code) =>
    call("POST", "/api/auth/recover", { body: { username: "renewer", code, password } });
  assert.equal((await recover(user.code)).status, 401);
  assert.equal((await recover(data.recovery_code)).status, 200);
});

test("deleting an account needs the password and removes everything", async () => {
  const [user, witness] = [await signUp("goner"), await signUp("witness")];
  const mine = (await review(user, 5)).data;
  const theirs = (await review(witness, 5)).data;
  await call("PUT", "/api/library/5", { cookie: user.cookie });
  const report = (from, id) =>
    call("POST", `/api/reviews/${id}/report`, { cookie: from.cookie, body: { reason: "spam" } });
  assert.equal((await report(user, theirs.id)).status, 204);
  assert.equal((await report(witness, mine.id)).status, 204);

  const remove = (secret) =>
    call("DELETE", "/api/auth/account", { cookie: user.cookie, body: { password: secret } });
  assert.equal((await remove("wrong-password")).status, 401);
  assert.equal((await remove(password)).status, 204);

  const left = await pool.query(
    `SELECT (SELECT COUNT(*) FROM users WHERE id = $1)
          + (SELECT COUNT(*) FROM reviews WHERE user_id = $1 OR username = 'goner')
          + (SELECT COUNT(*) FROM saved_games WHERE user_id = $1)
          + (SELECT COUNT(*) FROM review_reports) AS rows,
            (SELECT COUNT(*) FROM reviews WHERE username = 'witness') AS witness`,
    [user.id]
  );
  assert.deepEqual(left.rows[0], { rows: "0", witness: "1" });
  assert.equal((await call("GET", "/api/library", { cookie: user.cookie })).status, 401);
});

test("moderators see reports and can keep or delete reviews", async () => {
  const [writer, reader, boss] = [
    await signUp("writer"),
    await signUp("reader"),
    await signUp("boss"),
  ];
  const first = (await review(writer, 7)).data;
  const second = (await review(writer, 8)).data;
  const report = (user, id, reason = "abuse") =>
    call("POST", `/api/reviews/${id}/report`, { cookie: user.cookie, body: { reason } });
  assert.equal((await report(reader, first.id, "<script>")).status, 400);
  assert.equal((await report(writer, first.id)).status, 400);
  assert.equal((await report({}, first.id)).status, 401);
  await report(reader, first.id);
  assert.equal((await report(reader, first.id)).status, 204);
  await report(reader, second.id);

  const act = (method, route) => call(method, `/api/moderation${route}`, { cookie: boss.cookie });
  assert.equal((await act("DELETE", `/${first.id}/review`)).status, 404);
  await pool.query("UPDATE users SET is_admin = TRUE WHERE id = $1", [boss.id]);
  const list = (await act("GET", "")).data;
  assert.deepEqual(list.map((item) => [item.id, item.reports]), [[first.id, 1], [second.id, 1]]);
  assert.equal((await act("DELETE", `/${first.id}/review`)).status, 204);
  assert.equal((await act("DELETE", `/${second.id}/reports`)).status, 204);
  assert.deepEqual((await act("GET", "")).data, []);
  const { data } = await call("GET", "/api/games/8");
  assert.ok(data.reviews.some((item) => item.id === second.id));
});

test("only covers from known hosts are passed on", async () => {
  const { rows } = await pool.query(
    `INSERT INTO games (title, genre, description, cover_image_url, release_year)
     VALUES ('Inside', 'Test', 'Test', 'http://127.0.0.1:5432/x', 2026),
            ('Lookalike', 'Test', 'Test', 'https://img.itch.zone.evil.example/x.png', 2026)
     RETURNING id`
  );
  for (const { id } of rows) {
    assert.equal((await call("GET", `/api/games/${id}/cover`)).status, 404);
  }
  await pool.query("DELETE FROM games WHERE genre = 'Test'");
  assert.equal((await call("GET", "/api/games/abc/cover")).status, 400);
});

test("the guessing game keeps its answer until the end", async () => {
  const { data } = await call("GET", "/api/guess");
  const one = await call("POST", "/api/guess", { body: { day: data.day, guesses: [1] } });
  if (!one.data.solved) {
    assert.equal(one.data.answer, null);
  }
});

test("limits count a whole IPv6 network as one visitor", async () => {
  assert.equal(visitorKey("::ffff:10.1.2.3"), "10.1.2.3");
  assert.equal(visitorKey("10.1.2.3"), "10.1.2.3");
  assert.equal(visitorKey("2001:db8:1:2::1"), visitorKey("2001:0DB8:1:2:a:b:c:d"));
  assert.notEqual(visitorKey("2001:db8:1:2::1"), visitorKey("2001:db8:1:3::1"));
  assert.equal(visitorKey("::1"), "0:0:0:0::/64");
  const body = { username: "target-v6", password: "wrong-password" };
  const statuses = [];
  for (let i = 1; i <= 6; i += 1) {
    statuses.push((await call("POST", "/api/auth/login", { ip: `2001:db8::${i}`, body })).status);
  }
  assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
});

test("a game with many reviews sends the newest 100 and always your own", async () => {
  const user = await signUp("early");
  const own = (await review(user, 30)).data;
  await pool.query(
    `INSERT INTO reviews (game_id, username, rating, review_text, created_at)
     SELECT 30, 'Someone', 7, 'Fine', NOW() + INTERVAL '1 hour' FROM generate_series(1, 150)`
  );
  const mine = (await call("GET", "/api/games/30", { cookie: user.cookie })).data;
  assert.equal(mine.reviews.length, 100);
  assert.equal(mine.reviews[0].id, own.id);
  assert.equal(mine.review_count, 151);
  const { data } = await call("GET", "/api/games/30");
  assert.ok(data.reviews.every((item) => item.id !== own.id));
});

test("losing database connections doesn't crash the server", async () => {
  const users = await Promise.all(["cut1", "cut2", "cut3", "cut4"].map(signUp));
  let done = false;
  const cutting = (async () => {
    while (!done) {
      await pool.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
         WHERE pid <> pg_backend_pid() AND datname = current_database() AND application_name = ''`
      );
    }
  })();
  // They may fail, but have to be answered.
  await Promise.all(
    users.map(({ cookie }) =>
      call("DELETE", "/api/auth/account", { cookie, body: { password } })
    )
  );
  done = true;
  await cutting;
  assert.equal(server.exitCode, null);
  assert.equal((await call("GET", "/api/games/1")).status, 200);
});

test("one visitor can't flood the site", async () => {
  const results = await Promise.all(
    Array.from({ length: 320 }, () => call("GET", "/api/games/genres", { ip: "10.7.7.7" }))
  );
  assert.equal(results.filter((result) => result.status === 200).length, 300);
  assert.equal((await call("GET", "/api/games/genres")).status, 200);
});
