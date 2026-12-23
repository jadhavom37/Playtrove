/** Steam serves every screenshot in a small size too; other URLs pass through. */
export function thumbnail(url) {
  return url.replace(".1920x1080.", ".600x338.");
}
