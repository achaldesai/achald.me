type VisitStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Send = (url: string, init: { method: string }) => Promise<Response>;

const COUNTED_ON = "visit-counted-on";

/**
 * Returns the site's visit count, or null if the counter can't be reached.
 * Adds a visit unless this browser was already counted today.
 */
export async function countVisit(
  getStorage: () => VisitStorage = () => window.localStorage,
  send: Send = (url, init) => fetch(url, init),
  now = new Date()
): Promise<number | null> {
  const today = now.toDateString();
  let isNew = false;
  try {
    const storage = getStorage();
    if (storage.getItem(COUNTED_ON) !== today) {
      storage.setItem(COUNTED_ON, today);
      isNew = true;
    }
  } catch {
    // Storage is blocked. Only read the count, or every reload would add to it.
  }

  try {
    const response = await send("/api/visits", { method: isNew ? "POST" : "GET" });
    if (!response.ok) throw new Error(`The visit counter answered ${response.status}`);
    return (await response.json()).visits;
  } catch {
    if (isNew) getStorage().removeItem(COUNTED_ON);
    return null;
  }
}
