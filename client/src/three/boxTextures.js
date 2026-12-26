import { CanvasTexture, SRGBColorSpace, Texture } from "three";
import { coverPassThrough } from "../api";

const FONT = "Geist, system-ui, sans-serif";
const BOX_SHAPE = 2 / 3;

function draw(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Writes wrapped text. */
function write(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (context.measureText(longer).width <= maxWidth || !lines.at(-1)) {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(word);
    }
  }
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) {
    shown[maxLines - 1] += "…";
  }
  shown.forEach((line, index) => context.fillText(line, x, y + index * lineHeight, maxWidth));
}

/** Shown until the cover has loaded, and kept if it never does. */
export const plateTexture = (game, color) =>
  draw(512, 768, (context, width, height) => {
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#fff";
    context.font = `600 56px ${FONT}`;
    context.textBaseline = "top";
    write(context, game.title, 44, 52, width - 88, 64, 8);
  });

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    // WebGL may only use pictures whose host allows it.
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

/** The cover as a texture, cropped to the shape of a box. */
export async function coverTexture(game) {
  const passed = coverPassThrough(game.id);
  // itch.io never allows it, so our server passes its covers on.
  const image = game.cover_image_url.startsWith("https://img.itch.zone/")
    ? await loadImage(passed)
    : await loadImage(game.cover_image_url).catch(() => loadImage(passed));
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const shape = image.naturalWidth / image.naturalHeight;
  const width = Math.min(1, BOX_SHAPE / shape);
  const height = Math.min(1, shape / BOX_SHAPE);
  texture.repeat.set(width, height);
  texture.offset.set((1 - width) / 2, (1 - height) / 2);
  texture.needsUpdate = true;
  return texture;
}
