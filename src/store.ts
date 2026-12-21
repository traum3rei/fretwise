import type { Database } from "./database.types";
import { create } from "zustand";
import { createClient } from "@supabase/supabase-js";
import { settings, type Entry } from "./progress";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const expiredLink =
  typeof location !== "undefined" &&
  [location.hash.slice(1), location.search].some((part) =>
    new URLSearchParams(part).has("error_code"),
  );
export const client = url && key ? createClient<Database>(url, key) : null;
const read = (k: string): Entry[] => {
  try {
    const value = JSON.parse(localStorage.getItem(k) || "[]");
    if (!Array.isArray(value)) throw Error("Invalid event history");
    return value;
  } catch {
    // A file preview or privacy mode may deny storage entirely.
    return [];
  }
};
const merge = (a: Entry[], b: Entry[]) =>
  [...new Map([...a, ...b].map((x) => [x.id, x])).values()].sort(
    (x, y) => x.at - y.at,
  );
export const useData = create<{
  user: string;
  email: string;
  rows: Entry[];
  status: string;
  callback: "recovery" | "expired" | null;
}>(() => ({
  callback: expiredLink ? "expired" : null,
  user: "guest",
  email: "",
  rows: read("guest"),
  status: client ? "Connecting…" : "Local profile",
}));
export const prefs = (rows: Entry[]) => {
  const d = rows.findLast((x) => x.data.type === "settings")?.data;
  return { ...settings, ...(d?.type === "settings" ? d.value : {}) };
};
let running = false;
export function add(data: Entry["data"]) {
  const { user, rows } = useData.getState(),
    e = { id: crypto.randomUUID(), at: Date.now(), data };
  const k = user === "guest" ? user : "pending-" + user;
  try {
    localStorage.setItem(k, JSON.stringify([...read(k), e]));
  } catch {
    alert("Storage is full. This entry is only in memory. Export your data.");
  }
  useData.setState({
    rows: [...rows, e],
    ...(user !== "guest" ? { status: "Pending upload" } : {}),
  });
  if (user !== "guest") void sync();
}
export async function sync() {
  const { user } = useData.getState();
  if (!client || user === "guest" || running) return;
  const k = "pending-" + user;
  running = true;
  try {
    const pending = read(k);
    if (pending.length) {
      const { error } = await client.from("events").upsert(
        pending.map((e) => ({ ...e, owner: user })),
        { ignoreDuplicates: true, onConflict: "owner,id" },
      );
      if (error) throw error;
      localStorage.setItem(
        k,
        JSON.stringify(
          read(k).filter((x) => !pending.some((y) => y.id === x.id)),
        ),
      );
    }
    let all: Entry[] = [];
    for (;;) {
      const { data, error } = await client
        .from("events")
        .select("id,at,data")
        .eq("owner", user)
        .order("at")
        .order("id")
        .range(all.length, all.length + 499);
      if (error) throw error;
      all.push(...(data as Entry[]));
      if (data.length < 500) break;
    }
    if (user === useData.getState().user)
      useData.setState({
        rows: merge(all, useData.getState().rows),
        status: read(k).length ? "Pending upload" : "Synced",
      });
  } catch {
    if (user === useData.getState().user)
      useData.setState({
        status: "Sync failed • " + read(k).length + " queued. Retrying.",
      });
  } finally {
    running = false;
  }
}
client?.auth.onAuthStateChange((event, s) => {
  const user = s?.user.id || "guest";
  const previous = useData.getState().user;
  if (
    previous !== "guest" &&
    user !== previous &&
    typeof caches !== "undefined"
  ) {
    void caches.delete("fretwise-scores-" + previous).catch(() => {});
  }
  if (event === "PASSWORD_RECOVERY" && s)
    useData.setState({ callback: "recovery" });
  if (event === "SIGNED_OUT" || event === "SIGNED_IN")
    useData.setState({ callback: null });
  if (
    user !== useData.getState().user ||
    useData.getState().status === "Connecting…"
  ) {
    useData.setState({
      user,
      email: s?.user.email || "",
      rows: read(user === "guest" ? user : "pending-" + user),
      status: s ? "Loading…" : "Local profile",
    });
    setTimeout(sync, 0);
  }
});
window.addEventListener("online", sync);
window.addEventListener("focus", sync);
setInterval(() => {
  if (!document.hidden) void sync();
}, 30000);
