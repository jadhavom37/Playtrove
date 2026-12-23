/** Button text for a game's own link, based on where it goes. */
export function playLabel(url) {
  const { hostname } = new URL(url);
  if (hostname.endsWith("itch.io")) {
    return "Play on itch.io";
  }
  if (hostname === "play.google.com") {
    return "Get it on Google Play";
  }
  return "Play this game";
}
