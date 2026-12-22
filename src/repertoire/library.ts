import type { Song } from "./songs";
import type { Study } from "../technique/score";
import type { Mode } from "../technique/training";

export type PracticeSetup = {
  startNote?: number;
  endNote?: number;
  bpm: number;
  target: number;
  first: number;
  last: number;
  mode: Mode;
  needed: number;
  increment: number;
  count: number;
  rest: number;
  click: boolean;
  accent: boolean;
  loop: boolean;
  repeats: number;
};
export type Original = { id: string; name: string; song: string };
export type Shelf = {
  songs: Song[];
  clips: { song: string; study: Study }[];
  files: Original[];
  setups: Record<string, PracticeSetup>;
  artist: string;
  genre: string;
  instrument: string;
  level: number;
};
export const empty: Shelf = {
  songs: [],
  clips: [],
  files: [],
  setups: {},
  artist: "",
  genre: "",
  instrument: "",
  level: 5,
};
export type Item = { item: string; payload: Record<string, unknown> };
// Independent rows let a second device add a passage without replacing other songs.
export function changes(update: Partial<Shelf>, prior: Shelf = empty): Item[] {
  const a: Item[] = [];
  for (const song of update.songs ?? [])
    if (!prior.songs.some((x) => x.id === song.id))
      a.push({ item: "song/" + song.id, payload: song });
  for (const clip of update.clips ?? [])
    if (!prior.clips.some((x) => x.study.id === clip.study.id))
      a.push({ item: "clip/" + clip.study.id, payload: clip });
  for (const file of update.files ?? [])
    if (!prior.files.some((x) => x.id === file.id))
      a.push({ item: "file/" + file.id, payload: file });
  for (const [id, payload] of Object.entries(update.setups ?? {}))
    if (payload !== prior.setups[id]) a.push({ item: "setup/" + id, payload });
  for (const key of ["artist", "genre", "instrument", "level"] as const)
    if (update[key] !== undefined && prior[key] !== update[key])
      a.push({ item: key, payload: { value: update[key] } });
  return a;
}
export function unpack(items: Item[]): Shelf {
  const shelf: Shelf = {
    ...empty,
    songs: [],
    clips: [],
    files: [],
    setups: {},
  };
  for (const { item, payload: p } of items) {
    const [kind, id] = item.split("/");
    if (
      kind === "song" &&
      p.id === id &&
      typeof p.title === "string" &&
      Array.isArray(p.groups)
    )
      shelf.songs.push({ ...(p as Song), link: "" });
    if (
      kind === "clip" &&
      typeof p.song === "string" &&
      (p.study as Study)?.id === id &&
      Array.isArray((p.study as Study)?.bars)
    )
      shelf.clips.push(p as Shelf["clips"][number]);
    if (kind === "file" && id && p.id === id && typeof p.name === "string")
      shelf.files.push(p as Original);
    if (kind === "setup" && id?.startsWith("clip-"))
      shelf.setups[id] = p as PracticeSetup;
    if (
      (kind === "artist" || kind === "genre" || kind === "instrument") &&
      typeof p.value === "string"
    )
      shelf[kind] = p.value;
    if (kind === "level" && typeof p.value === "number") shelf.level = p.value;
  }
  return shelf;
}
export function mergeRows(...lists: Item[][]) {
  return [...new Map(lists.flat().map((x) => [x.item, x])).values()];
}
