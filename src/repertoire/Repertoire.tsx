import { useState } from "react";
import { families } from "../technique/library";
import { Trainer } from "../technique/Trainer";
import { Select, Back } from "../common";
import { songs, type Song } from "./songs";
import { type Study } from "../technique/score";
import { readScore } from "./load";
import { passage, type Part } from "./import";
import { useData } from "../store";
import { takes, best } from "../technique/training";
import "../technique/technique.css";
type Shelf = {
  songs: Song[];
  clips: { song: string; study: Study }[];
  artist: string;
  genre: string;
  instrument: string;
  level: number;
};
const empty: Shelf = {
  songs: [],
  clips: [],
  artist: "",
  genre: "",
  instrument: "",
  level: 5,
};
export default function Repertoire({
  initial = -1,
  practice,
}: {
  initial?: number;
  practice: (n: number) => void;
}) {
  const { user, rows } = useData(),
    key = "fretwise.shelf." + user;
  const [shelf, set] = useState<Shelf>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") || empty;
    } catch {
      return empty;
    }
  });
  const [q, search] = useState(""),
    [focus, filter] = useState(initial),
    [song, select] = useState<Song>(),
    [name, title] = useState(""),
    [by, artist] = useState("");
  const [parts, load] = useState<Part[]>([]),
    [track, choose] = useState(0),
    [start, from] = useState(1),
    [end, to] = useState(1),
    [tag, mark] = useState(Math.max(initial, 0));
  const [error, warn] = useState(""),
    [clip, open] = useState<Study>(),
    [busy, wait] = useState(false);
  const all = [...shelf.songs, ...songs];
  function save(p: Partial<Shelf>) {
    const value = { ...shelf, ...p };
    try {
      localStorage.setItem(key, JSON.stringify(value));
      set(value);
      warn("");
    } catch {
      warn("Device storage full. Passage was not saved.");
    }
  }
  const rank = (x: Song) =>
    Number(x.genre === shelf.genre) +
    Number(x.instrument === shelf.instrument) +
    Number(
      (shelf.artist &&
        x.artist.toLowerCase().includes(shelf.artist.toLowerCase())) ||
        false,
    ) *
      2;
  const choices = all
    .filter(
      (x) =>
        x.level <= shelf.level &&
        (focus < 0 ||
          x.groups.includes(focus) ||
          shelf.clips.some(
            (c) => c.song === x.id && c.study.group === focus,
          )) &&
        [
          x.title,
          x.artist,
          x.genre,
          x.instrument,
          ...x.groups.map((i) => families[i]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) => rank(b) - rank(a));
  const part = parts[track];
  if (clip) return <Trainer study={clip} back={() => open(undefined)} />;
  if (song)
    return (
      <>
        <Back
          go={() => {
            select(undefined);
            load([]);
            warn("");
          }}
          title="Repertoire"
        />
        <h1>{song.title}</h1>
        <p>
          {song.artist} · {song.focus}
        </p>
        <div className="row">
          {song.link && (
            <a href={song.link} target="_blank" rel="noopener noreferrer">
              Open lesson or official score ↗
            </a>
          )}
          {song.groups.map((n) => (
            <button key={n} onClick={() => practice(n)}>
              {families[n]} drills
            </button>
          ))}
        </div>
        <div className="panel">
          <h2>Passages</h2>
          {shelf.clips
            .filter((x) => x.song === song.id)
            .map(({ study }) => (
              <button
                key={study.id}
                className="strip"
                onClick={() => open(study)}
              >
                <div>
                  {study.title}
                  <small>
                    {families[study.group]} · {study.tags[0]} · Best{" "}
                    {best(takes(rows).filter((a) => a.id === study.id)) || "—"}{" "}
                    BPM
                  </small>
                </div>
              </button>
            ))}
          <p>
            Import only a score you are authorized to use. Saved excerpts stay
            in this browser. Practice metrics sync without the score. Use a
            standard six-string part with one voice and complete measures.
          </p>
          <label>
            Guitar Pro or MusicXML · up to 5 MB
            <input
              type="file"
              disabled={busy}
              accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                wait(true);
                load([]);
                warn("");
                try {
                  const parsed = await readScore(file);
                  if (!parsed.length)
                    throw Error("No suitable guitar track found.");
                  choose(0);
                  from(1);
                  to(1);
                  load(parsed);
                } catch (e) {
                  warn(String(e));
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {busy && <p>Reading score…</p>}
          {part && (
            <>
              <div className="fields">
                <Select
                  name="Track"
                  values={parts.map((_, i) => i)}
                  labels={parts.map((x) => x.name)}
                  value={track}
                  set={(v) => {
                    choose(v);
                    from(1);
                    to(1);
                  }}
                />
                <Select
                  name="Technique"
                  values={families}
                  value={families[tag]}
                  set={(v) => mark(families.indexOf(v))}
                />
                <label>
                  First measure
                  <input
                    type="number"
                    min={1}
                    max={part.bars.length}
                    value={start}
                    onChange={(e) => {
                      from(+e.target.value);
                      to(Math.max(end, +e.target.value));
                    }}
                  />
                </label>
                <label>
                  Last of {part.bars.length}
                  <input
                    type="number"
                    min={start}
                    max={part.bars.length}
                    value={end}
                    onChange={(e) => to(+e.target.value)}
                  />
                </label>
              </div>
              <small>
                Save up to eight measures. Check generated positions against
                your source. Fingerings, ornaments, repeats and tempo changes
                are not reproduced.
              </small>
              <button
                onClick={() => {
                  try {
                    const study = passage(
                      { ...part, title: song.title },
                      start,
                      end,
                      "clip-" + crypto.randomUUID(),
                      tag,
                    );
                    save({ clips: [...shelf.clips, { song: song.id, study }] });
                  } catch (e) {
                    warn(String(e));
                  }
                }}
              >
                Save passage
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </>
    );
  return (
    <>
      <h1>Repertoire</h1>
      <p>
        Optional real-song applications. Tags include suggested
        reinterpretations. Lessons and official scores open on the educator’s or
        publisher’s site and may cost money.
      </p>
      <div className="fields">
        <label>
          Search library
          <input
            type="search"
            value={q}
            placeholder="Title, artist, technique"
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Select
          name="Technique"
          values={["All", ...families]}
          value={families[focus] ?? "All"}
          set={(x) => filter(families.indexOf(x))}
        />
        <Select
          name="Maximum difficulty"
          values={[1, 2, 3, 4, 5]}
          value={shelf.level}
          set={(level) => save({ level })}
        />
      </div>
      <details>
        <summary>Recommendation preferences</summary>
        <div className="fields">
          {(["genre", "instrument"] as const).map((field) => (
            <Select
              key={field}
              name={"Preferred " + field}
              values={["Any", ...new Set(all.map((x) => x[field]))]}
              value={shelf[field] || "Any"}
              set={(x) => save({ [field]: x === "Any" ? "" : x })}
            />
          ))}
          <label>
            Preferred artist
            <input
              value={shelf.artist}
              onChange={(e) => save({ artist: e.target.value })}
            />
          </label>
        </div>
      </details>
      <details>
        <summary>Add a song or import your score</summary>
        <div className="fields">
          <label>
            Title
            <input value={name} onChange={(e) => title(e.target.value)} />
          </label>
          <label>
            Artist
            <input value={by} onChange={(e) => artist(e.target.value)} />
          </label>
          <Select
            name="Technique"
            values={families}
            value={families[tag]}
            set={(x) => mark(families.indexOf(x))}
          />
        </div>
        <button
          disabled={!name.trim()}
          onClick={() => {
            const added = {
              id: crypto.randomUUID(),
              title: name.trim(),
              artist: by || "Personal",
              groups: [tag],
              level: shelf.level,
              genre: shelf.genre || "Other",
              instrument: shelf.instrument || "Guitar",
              focus: "Choose an authorized passage to study.",
              link: "",
            };
            save({ songs: [added, ...shelf.songs] });
            title("");
            search("");
            filter(-1);
            select(added);
          }}
        >
          Add song
        </button>
      </details>
      {error && <p>{error}</p>}
      {!choices.length && (
        <p>Try a higher difficulty limit or a broader search.</p>
      )}
      {choices.map((x) => (
        <button
          key={x.id}
          className="strip"
          onClick={() => {
            select(x);
            mark(focus < 0 ? x.groups[0] : focus);
            window.scrollTo(0, 0);
          }}
        >
          <b>{x.level}/5</b>
          <div>
            {x.title} · {x.artist}
            <small>
              {x.genre} · {x.instrument} ·{" "}
              {x.groups.map((n) => families[n]).join(" / ")}
            </small>
            <small>{x.focus}</small>
          </div>
        </button>
      ))}
    </>
  );
}
