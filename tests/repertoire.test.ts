import { it, expect, vi } from "vitest";
import {
  changes,
  mergeRows,
  unpack,
  type Item,
} from "../src/repertoire/library";
import { upload, retrieve, deleteScores } from "../src/repertoire/files";
import { lessons } from "../src/technique/library";
import { songs } from "../src/repertoire/songs";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
// @ts-ignore local DOM harness
import { JSDOM } from "jsdom";
import { useLibrary } from "../src/repertoire/useLibrary";

const mock = vi.hoisted(() => ({
  user: "alice",
  upload: vi.fn(),
  download: vi.fn(),
  list: vi.fn(),
  remove: vi.fn(),
  write: vi.fn(),
  read: vi.fn(),
}));
vi.mock("../src/store", () => ({
  useData: { getState: () => ({ user: mock.user }) },
  client: {
    storage: { from: () => mock },
    from: () => ({
      upsert: mock.write,
      select() {
        return this;
      },
      eq() {
        return this;
      },
      order() {
        return this;
      },
      range: mock.read,
    }),
  },
}));
it("joins independent device edits and preserves practice metadata", () => {
  const song = { ...songs[0], id: "personal", link: "" };
  const a = changes({
    songs: [song],
    artist: "A",
    clips: [{ song: song.id, study: lessons[0] }],
  });
  const b = changes({
    clips: [{ song: song.id, study: lessons[1] }],
    files: [{ song: song.id, id: "score", name: "test.gp" }],
  });
  const saved = unpack(mergeRows(a, b, a));
  expect(saved.clips.length).toBe(2);
  expect(saved.files[0].name).toBe("test.gp");
  expect(saved.songs[0].id).toBe("personal");
});
it("uploads privately, downloads on another device, reuses cache and refuses a different account", async () => {
  const blobs = new Map<string, Response>();
  vi.stubGlobal("caches", {
    open: async () => ({
      put: (key: string, response: Response) => blobs.set(key, response),
      match: (key: string) => blobs.get(key)?.clone(),
    }),
  });
  const file = new File(["data"], "a.gp");
  mock.upload
    .mockResolvedValueOnce({ error: { message: "offline" } })
    .mockResolvedValue({ error: null });
  await expect(upload("alice", file)).rejects.toThrow("offline");
  const id = await upload("alice", file);
  const ref = { song: "one", id, name: file.name };
  expect(mock.upload).toHaveBeenLastCalledWith(
    "alice/" + id,
    file,
    expect.objectContaining({ upsert: false }),
  );
  blobs.clear();
  mock.download.mockResolvedValue({ data: file, error: null });
  expect(await (await retrieve("alice", ref)).text()).toBe("data");
  expect((await retrieve("alice", ref)).name).toBe("a.gp");
  expect(mock.download).toHaveBeenCalledTimes(1);
  await expect(retrieve("bob", ref)).rejects.toThrow();
  mock.list
    .mockResolvedValueOnce({ data: [{ name: id }] })
    .mockResolvedValue({ data: [] });
  mock.remove.mockResolvedValue({ data: [{}] });
  await deleteScores("alice");
  expect(mock.remove).toHaveBeenCalledWith(["alice/" + id]);
  vi.unstubAllGlobals();
});
it("migrates existing account passages, queues offline changes, and restores them on a fresh device", async () => {
  const server = new Map<string, Item>();
  mock.write.mockImplementation(async (batch: Item[]) => {
    batch.forEach((x) => server.set(x.item, x));
    return { error: null };
  });
  mock.read.mockImplementation(async () => ({ data: [...server.values()] }));
  let library: ReturnType<typeof useLibrary>;
  function App() {
    library = useLibrary("alice");
    return null;
  }
  function mount(legacy = false) {
    const dom = new JSDOM("<main></main>", { url: "https://example.test" });
    vi.stubGlobal("window", dom.window);
    vi.stubGlobal("document", dom.window.document);
    vi.stubGlobal("localStorage", dom.window.localStorage);
    if (legacy)
      localStorage.setItem(
        "fretwise.shelf.alice",
        JSON.stringify({ clips: [{ song: "song", study: lessons[0] }] }),
      );
    const root = createRoot(document.querySelector("main")!);
    root.render(createElement(App));
    return () => {
      root.unmount();
      dom.window.close();
    };
  }
  let close = mount(true);
  await vi.waitFor(() => expect(library.status).toContain("synced"));
  expect(library!.shelf.clips).toHaveLength(1);
  mock.write.mockResolvedValueOnce({ error: "offline" });
  library!.save({
    artist: "Jazz",
    setups: {
      "clip-one": {
        bpm: 77,
        target: 96,
        mode: "Manual",
        count: 2,
        rest: 4,
        loop: true,
        accent: true,
        click: true,
        needed: 3,
        increment: 2,
        first: 0,
        last: 1,
        repeats: 1,
      },
    },
  });
  await library!.refresh();
  expect(localStorage.getItem("fretwise.repertoire.pending.alice")).toContain(
    "Jazz",
  );
  await library!.refresh();
  close();
  close = mount();
  await vi.waitFor(() => expect(library.shelf.setups["clip-one"].bpm).toBe(77));
  expect(library!.shelf.artist).toBe("Jazz");
  expect(library!.shelf.clips).toHaveLength(1);
  close();
  await new Promise((resolve) => setImmediate(resolve));
  vi.unstubAllGlobals();
});
