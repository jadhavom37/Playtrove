/**
 * Browser storage that never throws. Reading it fails when someone blocks site
 * data, and writing fails when it's full; neither should break the page.
 */
export function readStored(key, area = "localStorage") {
  try {
    return globalThis[area].getItem(key);
  } catch {
    return null;
  }
}

/** Returns whether it was saved. */
export function writeStored(key, value, area = "localStorage") {
  try {
    globalThis[area].setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeStored(key) {
  try {
    globalThis.localStorage.removeItem(key);
  } catch {
    // Nothing is stored when storage is blocked.
  }
}
