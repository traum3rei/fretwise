import { useEffect, useRef, useState } from "react";
import { client, useData } from "../store";
import {
  changes,
  empty,
  mergeRows,
  unpack,
  type Shelf,
  type Item,
} from "./library";

const queueKey = (id: string) => "fretwise.repertoire.pending." + id;
function pending(id: string): Item[] {
  return JSON.parse(localStorage.getItem(queueKey(id)) ?? "[]");
}
const running = new Map<string, Promise<void>>();
async function flush(user: string) {
  if (!client) return;
  const active = running.get(user);
  if (active) return active;
  const send = async () => {
    while (useData.getState().user === user) {
      const batch = pending(user).slice(0, 20);
      if (!batch.length) return;
      const { error } = await client!.from("repertoire").upsert(
        batch.map((x) => ({ ...x, owner: user })),
        { onConflict: "owner,item" },
      );
      if (error) throw error;
      const left = pending(user).filter(
        (row) =>
          !batch.some(
            (x) =>
              x.item === row.item &&
              JSON.stringify(x.payload) === JSON.stringify(row.payload),
          ),
      );
      localStorage.setItem(queueKey(user), JSON.stringify(left));
    }
  };
  const job = send().finally(() => running.delete(user));
  running.set(user, job);
  return job;
}
export function useLibrary(user: string) {
  const key = "fretwise.shelf." + user;
  const cloud = !!client && user !== "guest";
  const [shelf, set] = useState<Shelf>(() => {
    try {
      const old = {
        ...empty,
        ...JSON.parse(localStorage.getItem(key) ?? "{}"),
      };
      return cloud ? unpack(mergeRows(changes(old), pending(user))) : old;
    } catch {
      return empty;
    }
  });
  const debounce = useRef(0);
  const current = useRef(shelf),
    version = useRef(0),
    working = useRef(false);
  const [status, tell] = useState(
    cloud ? "Loading private library…" : "Saved on this device",
  );
  async function refresh(pull = true) {
    if (!cloud || working.current || useData.getState().user !== user) return;
    working.current = true;
    const revision = version.current;
    try {
      const legacy = localStorage.getItem(key);
      if (legacy) {
        const old = changes({ ...empty, ...JSON.parse(legacy) });
        if (old.length) {
          const result = await client!.from("repertoire").upsert(
            old.map((x) => ({ ...x, owner: user })),
            { ignoreDuplicates: true, onConflict: "owner,item" },
          );
          if (result.error) throw result.error;
        }
        localStorage.removeItem(key);
      }
      await flush(user);
      if (!pull) {
        if (revision === version.current) tell("Private library synced");
        return;
      }
      const remote: Item[] = [];
      for (;;) {
        const { data, error } = await client!
          .from("repertoire")
          .select("item,payload")
          .eq("owner", user)
          .order("item")
          .range(remote.length, remote.length + 99);
        if (error) throw error;
        remote.push(...data);
        if (data.length < 100) break;
      }
      if (useData.getState().user === user && revision === version.current) {
        current.current = unpack(mergeRows(remote, pending(user)));
        set(current.current);
        tell("Private library synced");
      }
    } catch {
      tell(
        "Library sync failed. Check your connection and Supabase repertoire migration. Pending saves will retry.",
      );
    } finally {
      working.current = false;
      if (revision !== version.current) void refresh();
    }
  }
  useEffect(() => {
    if (!cloud) return;
    const check = () => {
      if (!document.hidden) void refresh();
    };
    void refresh();
    const timer = setInterval(check, 30000);
    window.addEventListener("online", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(debounce.current);
      void flush(user).catch(() => {});
      clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("focus", check);
    };
  }, [user]);
  function save(p: Partial<Shelf>) {
    if (useData.getState().user !== user)
      throw Error("Account changed. Reopen Repertoire.");
    const rows = changes(p, current.current);
    const value = unpack(mergeRows(changes(current.current), rows));
    if (cloud) {
      localStorage.setItem(
        queueKey(user),
        JSON.stringify(mergeRows(pending(user), rows)),
      );
      version.current++;
      tell("Syncing private library…");
      window.clearTimeout(debounce.current);
      debounce.current = window.setTimeout(() => void refresh(false), 350);
    } else localStorage.setItem(key, JSON.stringify(value));
    current.current = value;
    set(value);
  }
  return { shelf, save, cloud, status, refresh };
}
