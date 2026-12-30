import posthog from "posthog-js";
import { API, api, sendFile } from "./pm";

/**
 * The phone's waiting list for the Site Updates page. Each update is written to the phone's own database (IndexedDB) the moment it
 * is saved, so nothing is lost with no signal, a closed tab or a dead battery. It stays there until the server confirms it.
 * Every update carries an id made on the phone, so sending it twice (a dropped reply) can never save it twice: see
 * canda/src/services/siteUpdates.js.
 */
const DB = "buildsuite360-site", STORE = "queue";

const open = () => new Promise((resolve, reject) => {
  if (typeof indexedDB === "undefined") return reject(new Error("this browser cannot keep updates on the phone"));
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error || new Error("could not open the phone's storage"));
});
async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(req && "result" in req ? req.result : undefined); };
    t.onerror = t.onabort = () => { db.close(); reject(t.error || new Error("could not save on the phone")); };
  });
}

export const newId = (prefix) => {
  const rand = (globalThis.crypto?.randomUUID?.() || `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;      // 8 to 64 letters, digits, - and _: what the server accepts
};
export const queueAdd = (item) => run("readwrite", (s) => s.put({ status: "waiting", created: Date.now(), ...item }));
export const queueAll = async () => ((await run("readonly", (s) => s.getAll())) || []).sort((a, b) => a.created - b.created);
export const queueRemove = (id) => run("readwrite", (s) => s.delete(id));
export async function queuePatch(id, patch) {
  const item = ((await queueAll()).find((x) => x.id === id));
  if (item) await run("readwrite", (s) => s.put({ ...item, ...patch }));
}

/** Shrinks a phone photo (often 4-12 MB) to 1600 px on its long side as a JPEG, so it sends quickly on a poor connection. */
export async function shrinkPhoto(file) {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.8));
    return blob && blob.size < file.size ? blob : file;
  } catch { return file; }            // a format this browser can't open: send it as it is
}

/**
 * Sends what is waiting, oldest first. Stops (keeping everything) when there is no signal, the server is busy or the sign-in has
 * expired; an update the server REFUSES (a deleted project, a missing field) is marked failed with the reason and the rest go on.
 * Returns { sent, failed, stopped: null | "offline" | "session" | "terms" | "busy" }.
 */
let running = false;
export async function syncQueue() {
  if (running) return { sent: 0, failed: 0, stopped: "busy" };
  running = true;
  const out = { sent: 0, failed: 0, stopped: null };
  try {
    for (const item of await queueAll()) {
      if (item.status === "failed") continue;
      try {
        if (item.kind === "photo") {
          const q = new URLSearchParams({ client_id: item.id, project: item.project, name: item.name, note: item.note || "", ...(item.category ? { category: item.category } : {}) });
          await sendFile(`/api/site/photos?${q}`, item.blob);
        } else await api("/api/site/updates", { method: "POST", body: { client_id: item.id, kind: item.kind, data: item.data } });
        posthog.capture("site_update_submitted", { kind: item.kind });
        await queueRemove(item.id); out.sent++;
      } catch (e) {
        if (e.code === "network" || (typeof navigator !== "undefined" && navigator.onLine === false)) { out.stopped = "offline"; break; }
        if (e.status === 401) { out.stopped = "session"; break; }
        if (e.status === 403 && /accept the updated Terms/i.test(e.message)) { out.stopped = "terms"; break; }       // not a refusal of this update: the person has to accept the terms first
        if (!e.status || e.status >= 500 || e.status === 409 || e.status === 429) { out.stopped = "busy"; break; }
        await queuePatch(item.id, { status: "failed", error: e.message }); out.failed++;
        // PostHog Logs. No error message or update content: both can hold what the person typed.
        if (posthog.__loaded) posthog.logger.warn("site update refused by server", { kind: item.kind, status: e.status });
      }
    }
  } finally { running = false; }
  if (posthog.__loaded && (out.sent || out.failed || out.stopped)) {
    posthog.logger.info("site queue sync finished", { sent: out.sent, failed: out.failed, stopped: out.stopped || "none" });
  }
  return out;
}
export { API };
