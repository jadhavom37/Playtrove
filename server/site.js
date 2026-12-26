const express = require("express");
const fs = require("fs");
const path = require("path");
const { pool } = require("./db");
const { GAME_SELECT, SORTS, parseId } = require("./lib/gameQueries");

const PAGE_SIZE = 24;
const HOME_PICKS = 24;

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
  );

/** Tagged template that escapes every value, except HTML made by this same tag. */
class Html {
  constructor(text) {
    this.text = text;
  }
}
function html(strings, ...values) {
  const render = (value) => {
    if (Array.isArray(value)) {
      return value.map(render).join("");
    }
    if (value instanceof Html) {
      return value.text;
    }
    return value === null || value === undefined || value === false ? "" : escapeHtml(value);
  };
  return new Html(strings.reduce((text, part, index) => text + render(values[index - 1]) + part));
}

/**
 * Serves the built website. Every page arrives with its own title, description,
 * structured data and readable content, for search engines and AI crawlers that
 * don't run JavaScript. React replaces that content when it loads.
 */
function createSiteRouter(staticDir) {
  const router = express.Router();
  const template = fs.readFileSync(path.join(staticDir, "index.html"), "utf8");
  const { profile, studio, arcade, faq, privacy } = JSON.parse(
    fs.readFileSync(path.join(staticDir, ".content.json"), "utf8")
  );
  const siteUrl = (process.env.SITE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ""
  );
  const absolute = (url) => `${siteUrl}${url}`;

  const person = {
    "@type": "Person",
    "@id": absolute("/#developer"),
    name: profile.name,
    jobTitle: profile.role,
    url: absolute("/about"),
    sameAs: profile.links.map((link) => link.url),
  };
  const website = {
    "@type": "WebSite",
    "@id": absolute("/#website"),
    name: "Playtrove",
    url: absolute("/"),
    author: { "@id": person["@id"] },
  };
  const faqPage = {
    "@type": "FAQPage",
    mainEntity: faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  const breadcrumbs = (...steps) => ({
    "@type": "BreadcrumbList",
    itemListElement: steps.map(([name, url], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absolute(url),
    })),
  });

  function send(res, page) {
    const {
      title,
      description,
      canonical,
      image = "/og.png",
      schema = [],
      body,
      status = 200,
      index = true,
    } = page;
    const imageUrl = image.startsWith("/") ? absolute(image) : image;
    const graph = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [website, person, ...schema],
    }).replace(/</g, "\\u003c");
    const head = html`<title>${title}</title>
    <meta name="description" content="${description}" />
    ${index
      ? html`<link rel="canonical" href="${absolute(canonical)}" />`
      : html`<meta name="robots" content="noindex, follow" />`}
    <meta property="og:site_name" content="Playtrove" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${absolute(canonical)}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${index ? html`<script type="application/ld+json">${new Html(graph)}</script>` : null}`;

    // Functions, because "$&" in a replacement string would be special.
    const document = template
      .replace(/<meta\s+name="description"[^>]*>\s*/, "")
      .replace(/<title>[^<]*<\/title>/, () => head.text)
      .replace(
        '<div id="root"></div>',
        () => html`<div id="root"><main class="page">${body}</main></div>`.text
      );
    res.status(status).type("html").set("Cache-Control", "no-cache").send(document);
  }

  const gameLinks = (games) => html`<ul>
    ${games.map(
      (game) => html`<li><a href="/games/${game.id}">${game.title}</a> (${game.genre}, ${game.release_year}): ${game.description}</li>`
    )}
  </ul>`;
  const genreLinks = (genres) => html`<ul>
    ${genres.map(
      ({ genre, count }) => html`<li><a href="/browse?${new URLSearchParams({ genre }).toString()}">${genre}</a>: ${count} games</li>`
    )}
  </ul>`;
  const faqAnswers = faq.map(
    ({ question, answer }) =>
      html`<h2>${question}</h2>${answer.split("\n\n").map((paragraph) => html`<p>${paragraph}</p>`)}`
  );
  const siteLinks = html`<nav>
    <a href="/">Playtrove</a> <a href="/browse">Browse</a> <a href="/arcade">Arcade</a>
    <a href="/guess">Guess the game</a> <a href="/about">About</a>
  </nav>`;
  const itemList = (games) => ({
    "@type": "ItemList",
    itemListElement: games.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: game.title,
      url: absolute(`/games/${game.id}`),
    })),
  });

  const loadGenres = async () =>
    (
      await pool.query(
        "SELECT genre, COUNT(*)::int AS count FROM games GROUP BY genre ORDER BY count DESC, genre ASC"
      )
    ).rows;

  function sendNotFound(res) {
    send(res, {
      status: 404,
      index: false,
      title: "Page not found · Playtrove",
      description: "There is nothing at this address.",
      canonical: "/",
      body: html`${siteLinks}<h1>Nothing at this address</h1>`,
    });
  }

  /** Express 4 doesn't pass on errors from async handlers by itself. */
  const page = (handler) => (req, res, next) => handler(req, res).catch(next);

  router.get("/", page(async (_req, res) => {
    const [genres, top] = await Promise.all([
      loadGenres(),
      pool.query(`${GAME_SELECT} ORDER BY ${SORTS.critics}, g.id ASC LIMIT $1`, [HOME_PICKS]),
    ]);
    const total = genres.reduce((sum, { count }) => sum + count, 0);
    send(res, {
      title: "Playtrove: find your next game",
      description: `Browse ${total} games by genre, mood and critic score, play ${arcade.length} free arcade games in your browser, and guess the daily mystery game.`,
      canonical: "/",
      schema: [itemList(top.rows), faqPage],
      body: html`${siteLinks}
        <h1>Find a game for the mood you're in</h1>
        <p>Playtrove is a free game directory with ${total} games, ${arcade.length} built-in arcade games and a daily guessing game.</p>
        <h2>Critics' favourites</h2>${gameLinks(top.rows)}
        <h2>Browse by genre</h2>${genreLinks(genres)}
        <h2>Play in the arcade</h2>
        <ul>${arcade.map((game) => html`<li><a href="/arcade/${game.slug}">${game.title}</a>: ${game.blurb}</li>`)}</ul>
        <h2>In partnership with ${studio.name}</h2><p>${studio.text}</p>
        <h2>Hi, I'm ${profile.name}</h2><p>${profile.role}</p>
        ${profile.intro.map((text) => html`<p>${text}</p>`)}
        ${faqAnswers}`,
    });
  }));

  router.get("/browse", page(async (req, res) => {
    const text = (name) => (typeof req.query[name] === "string" ? req.query[name].trim() : "");
    const genres = await loadGenres();
    const genre = genres.find((option) => option.genre === text("genre"));
    const total = genre ? genre.count : genres.reduce((sum, { count }) => sum + count, 0);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const number = Math.min(pages, parseId(text("page")) || 1);
    // Searches, tags and sorted copies are endless variations of these pages.
    const index = !text("q") && !text("tag") && !(text("genre") && !genre);

    const games = await pool.query(
      `${GAME_SELECT} WHERE $1::text IS NULL OR g.genre = $1
       ORDER BY ${SORTS.critics}, g.id ASC LIMIT $2 OFFSET $3`,
      [genre?.genre || null, PAGE_SIZE, (number - 1) * PAGE_SIZE]
    );
    const urlFor = (n) => {
      const query = new URLSearchParams({
        ...(genre && { genre: genre.genre }),
        ...(n > 1 && { page: String(n) }),
      }).toString();
      return `/browse${query ? `?${query}` : ""}`;
    };
    const name = genre ? `${genre.genre} games` : "All games";
    send(res, {
      index,
      title: `${name}${number > 1 ? `, page ${number}` : ""} · Playtrove`,
      description: `${total} ${genre ? `${genre.genre} ` : ""}games ranked by critic score, with screenshots, release years and player reviews.`,
      canonical: urlFor(number),
      schema: [
        itemList(games.rows),
        breadcrumbs(["Playtrove", "/"], ["All games", "/browse"], ...(genre ? [[name, urlFor(1)]] : [])),
      ],
      body: html`${siteLinks}<h1>${name}</h1><p>${total} games</p>
        ${gameLinks(games.rows)}
        <p>${Array.from({ length: pages }, (_, i) => html`<a href="${urlFor(i + 1)}">Page ${i + 1}</a> `)}</p>
        <h2>Genres</h2>${genreLinks(genres)}`,
    });
  }));

  router.get("/games/:id", page(async (req, res) => {
    const id = parseId(req.params.id);
    const game = id && (await pool.query(`${GAME_SELECT} WHERE g.id = $1`, [id])).rows[0];
    if (!game) {
      return sendNotFound(res);
    }
    // Only reviews from accounts. The sample ones that came with the first
    // database must not reach search engines as real ratings.
    const [reviews, similar] = await Promise.all([
      pool.query(
        `SELECT username, rating, review_text, created_at FROM reviews
         WHERE game_id = $1 AND user_id IS NOT NULL ORDER BY created_at DESC LIMIT 20`,
        [id]
      ),
      pool.query(`${GAME_SELECT} WHERE g.genre = $1 AND g.id <> $2 ORDER BY ${SORTS.critics} LIMIT 6`, [
        game.genre,
        id,
      ]),
    ]);
    const url = `/games/${id}`;
    const genreUrl = `/browse?${new URLSearchParams({ genre: game.genre })}`;
    const by = game.developer ? ` by ${game.developer}` : "";
    return send(res, {
      title: `${game.title} (${game.release_year}) · Playtrove`,
      description: `${game.description} ${game.genre} game${by}, released in ${game.release_year}. See screenshots, reviews and similar games.`,
      canonical: url,
      image: game.screenshots[0] || game.cover_image_url,
      schema: [
        {
          "@type": "VideoGame",
          name: game.title,
          url: absolute(url),
          description: game.description,
          genre: game.genre,
          datePublished: String(game.release_year),
          image: [game.cover_image_url, ...game.screenshots.slice(0, 2)],
          keywords: game.tags.join(", "),
          ...(game.developer && { author: { "@type": "Organization", name: game.developer } }),
          ...(game.steam_app_id && {
            sameAs: `https://store.steampowered.com/app/${game.steam_app_id}/`,
          }),
          ...(reviews.rows.length && {
            review: reviews.rows.map((review) => ({
              "@type": "Review",
              author: { "@type": "Person", name: review.username },
              datePublished: review.created_at.toISOString().slice(0, 10),
              reviewBody: review.review_text,
              reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 10, worstRating: 1 },
            })),
          }),
        },
        breadcrumbs(["Playtrove", "/"], [`${game.genre} games`, genreUrl], [game.title, url]),
      ],
      body: html`${siteLinks}
        <h1>${game.title}</h1>
        <img src="${game.cover_image_url}" alt="${game.title} cover art" width="300" />
        <p>${game.description}</p>
        <dl>
          <dt>Genre</dt><dd><a href="${genreUrl}">${game.genre}</a></dd>
          <dt>Released</dt><dd>${game.release_year}</dd>
          ${game.developer && html`<dt>Developer</dt><dd>${game.developer}</dd>`}
          ${game.critic_score && html`<dt>Critic score</dt><dd>${game.critic_score} out of 100</dd>`}
          ${game.tags.length > 0 && html`<dt>Tags</dt><dd>${game.tags.join(", ")}</dd>`}
        </dl>
        ${reviews.rows.length > 0 && html`<h2>Player reviews</h2>
          ${reviews.rows.map((review) => html`<p>${review.username}, ${review.rating}/10: ${review.review_text}</p>`)}`}
        <h2>More ${game.genre} games</h2>${gameLinks(similar.rows)}`,
    });
  }));

  router.get("/arcade", (_req, res) =>
    send(res, {
      title: "Arcade: free browser games · Playtrove",
      description: `Play ${arcade.map((game) => game.title).join(", ")} free in your browser. No download and no account needed.`,
      canonical: "/arcade",
      schema: [breadcrumbs(["Playtrove", "/"], ["Arcade", "/arcade"])],
      body: html`${siteLinks}<h1>Arcade</h1>
        <p>${arcade.length} games built into Playtrove. No download and no account needed.</p>
        <ul>${arcade.map((game) => html`<li><a href="/arcade/${game.slug}">${game.title}</a>: ${game.blurb} ${game.players}.</li>`)}</ul>`,
    })
  );

  router.get("/arcade/:slug", (req, res) => {
    const game = arcade.find(({ slug }) => slug === req.params.slug);
    if (!game) {
      return sendNotFound(res);
    }
    const url = `/arcade/${game.slug}`;
    return send(res, {
      title: `Play ${game.title} online free · Playtrove`,
      description: `${game.blurb} ${game.players}. Free in your browser, with no download or account.`,
      canonical: url,
      schema: [
        {
          "@type": "VideoGame",
          name: game.title,
          url: absolute(url),
          description: game.blurb,
          gamePlatform: "Web browser",
          author: { "@id": person["@id"] },
          offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        },
        breadcrumbs(["Playtrove", "/"], ["Arcade", "/arcade"], [game.title, url]),
      ],
      body: html`${siteLinks}<h1>${game.title}</h1><p>${game.blurb}</p><p>${game.players}</p>
        <h2>How to play</h2><ul>${game.rules.map((rule) => html`<li>${rule}</li>`)}</ul>`,
    });
  });

  router.get("/guess", (_req, res) =>
    send(res, {
      title: "Guess the game: a daily video game puzzle · Playtrove",
      description: "One blurred screenshot, six guesses, one new mystery game every day. Free, with no account needed.",
      canonical: "/guess",
      schema: [breadcrumbs(["Playtrove", "/"], ["Guess the game", "/guess"])],
      body: html`${siteLinks}<h1>Guess the game</h1>
        <p>Name the game behind the blurred screenshot. You have six guesses, and every wrong one sharpens the picture and unlocks a clue. There's a new game every day at midnight in New York.</p>`,
    })
  );

  router.get("/about", (_req, res) =>
    send(res, {
      title: "About · Playtrove",
      description: `What Playtrove is, where its games and scores come from, and who built it: ${profile.name}, ${profile.role.charAt(0).toLowerCase()}${profile.role.slice(1)}.`,
      canonical: "/about",
      schema: [
        faqPage,
      ],
      body: html`${siteLinks}<h1>About Playtrove</h1>
        ${faqAnswers}
        <h2>Hi, I'm ${profile.name}</h2>
        ${profile.intro.map((text) => html`<p>${text}</p>`)}
        ${profile.work.map((item) => html`<p>${item.title}: ${item.text}</p>`)}
        <p>${profile.links.map((link) => html`<a href="${link.url}">${link.label}</a> `)}</p>`,
    })
  );

  router.get("/privacy", (_req, res) =>
    send(res, {
      title: "Privacy · Playtrove",
      description: "What Playtrove stores about you, who can see it and how to delete it.",
      canonical: "/privacy",
      body: html`${siteLinks}<h1>Privacy</h1>
        ${privacy.map(({ title, text }) => html`<h2>${title}</h2>${text.map((line) => html`<p>${line}</p>`)}`)}`,
    })
  );

  for (const [url, title] of [
    ["/login", "Log in"],
    ["/register", "Sign up"],
    ["/library", "Library"],
    ["/recover", "Reset your password"],
    ["/account", "Your account"],
  ]) {
    router.get(url, (_req, res) =>
      send(res, {
        index: false,
        title: `${title} · Playtrove`,
        description: `${title} on Playtrove.`,
        canonical: url,
        body: html`<h1>${title}</h1>`,
      })
    );
  }

  router.get("/robots.txt", (_req, res) => {
    res
      .type("text/plain")
      .send(`User-agent: *\nDisallow: /api/\n\nSitemap: ${absolute("/sitemap.xml")}\n`);
  });

  router.get("/sitemap.xml", page(async (_req, res) => {
    const [genres, games] = await Promise.all([
      loadGenres(),
      pool.query("SELECT id FROM games ORDER BY id"),
    ]);
    const urls = [
      "/",
      "/browse",
      "/arcade",
      "/guess",
      "/about",
      "/privacy",
      ...arcade.map((game) => `/arcade/${game.slug}`),
      ...genres.map(({ genre }) => `/browse?${new URLSearchParams({ genre })}`),
      ...games.rows.map(({ id }) => `/games/${id}`),
    ];
    res.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((url) => `<url><loc>${escapeHtml(absolute(url))}</loc></url>`)
        .join("\n")}\n</urlset>\n`
    );
  }));

  // File names in assets/ change with their content, so they can be kept for good.
  router.use(
    "/assets",
    express.static(path.join(staticDir, "assets"), { immutable: true, maxAge: "1y", index: false })
  );
  router.use(express.static(staticDir, { index: false, maxAge: "1h" }));
  router.use((_req, res) => sendNotFound(res));
  return router;
}

module.exports = { createSiteRouter };
