import { client, useData } from "../store";
import type { Original } from "./library";
const bucket = "fretwise-scores";
const cacheName = (user: string) => bucket + "-" + user;
export async function clearCache(user: string) {
  try {
    await caches.delete(cacheName(user));
  } catch {
    /* Cache storage is optional. */
  }
}
function storage(user: string) {
  if (!client || user === "guest" || useData.getState().user !== user)
    throw Error("Sign in again to access this score.");
  return client.storage.from(bucket);
}
async function remember(user: string, id: string, blob: Blob) {
  try {
    const cache = await caches.open(cacheName(user));
    if (useData.getState().user === user)
      await cache.put("/__private_scores/" + id, new Response(blob));
  } catch {
    /* Downloads still work when local storage is unavailable. */
  }
}
export async function discardUpload(user: string, id: string) {
  const { error } = await storage(user).remove([user + "/" + id]);
  if (error) throw error;
  try {
    await (
      await caches.open(cacheName(user))
    ).delete("/__private_scores/" + id);
  } catch {}
}
export async function upload(user: string, file: File) {
  const id = crypto.randomUUID();
  const { error } = await storage(user).upload(user + "/" + id, file, {
    contentType: "application/octet-stream",
    upsert: false,
  });
  if (error)
    throw Error(
      "Upload failed. Check your connection and private score storage. " +
        error.message,
    );
  await remember(user, id, file);
  return id;
}
export async function retrieve(user: string, ref: Original) {
  const store = storage(user);
  let blob: Blob | undefined;
  try {
    blob = await (
      await (
        await caches.open(cacheName(user))
      ).match("/__private_scores/" + ref.id)
    )?.blob();
  } catch {}
  if (!blob) {
    const { data, error } = await store.download(user + "/" + ref.id);
    if (error || !data)
      throw Error("Score download failed. " + (error?.message ?? "Try again."));
    blob = data;
    await remember(user, ref.id, blob);
  }
  storage(user);
  return new File([blob], ref.name);
}
// Storage objects owned by an Auth user must be removed through the Storage API before account deletion.
export async function deleteScores(user: string) {
  const store = storage(user);
  for (;;) {
    const { data, error } = await store.list(user, { limit: 100 });
    if (error) {
      if (/bucket not found/i.test(error.message)) return;
      throw error;
    }
    if (!data.length) return;
    const deleted = await store.remove(data.map((x) => user + "/" + x.name));
    if (deleted.error) throw deleted.error;
    if (!deleted.data?.length) throw Error("Could not remove private scores.");
  }
}
