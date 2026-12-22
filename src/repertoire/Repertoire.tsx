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
import { useLibrary } from "./useLibrary";
import type { Original, Shelf } from "./library";
import { discardUpload, upload, retrieve } from "./files";
export default function Repertoire({
  initial = -1,
  startImport = false,
  practice,
}: {
  initial?: number;
  startImport?: boolean;
  practice: (n: number) => void;
}) {
  const { user, rows } = useData();
  const { shelf, save: store, cloud, status, refresh } = useLibrary(user);
  const [source, fileSelected] = useState<File>();
  const syncStatus = cloud ? (
    <div className="row">
      <small role="status">{status}</small>
      <button onClick={() => void refresh()}>Sync library</button>
    </div>
  ) : null;
  const [importing, showImport] = useState(startImport);
  const [q, search] = useState(""),
    [focus, filter] = useState(initial),
    [song, select] = useState<Song>(),
    [name, title] = useState(""),
    [by, artist] = useState("");
  const [repeats, expand] = useState(false);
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
    try {
      store(p);
      warn("");
      return true;
    } catch {
      warn("Device storage full. Changes were not saved.");
      return false;
    }
  }
  function personalSong(): Song {
    return {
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
  const [restConsent, consent] = useState<{
    part: Part;
    start: number;
    end: number;
  }>();
  const countRests =
    !!restConsent &&
    restConsent.part === part &&
    restConsent.start === start &&
    restConsent.end === end;
  const adjusted =
    part?.bars
      .slice(start - 1, end)
      .flatMap((b, i) =>
        b.problem || b.warnings?.length ? [{ measure: start + i, bar: b }] : [],
      ) ?? [];
  const graceCount =
    part?.bars
      .slice(start - 1, end)
      .reduce(
        (sum, b) =>
          sum +
          b.items.reduce(
            (n, x) =>
              n + (x.ornaments ?? []).reduce((j, o) => j + o.steps.length, 0),
            0,
          ),
        0,
      ) ?? 0;
  const problems = adjusted.filter((x) => x.bar.problem);

  async function loadOriginal(original: Original) {
    wait(true);
    warn("");
    load([]);
    fileSelected(undefined);
    try {
      const file = await retrieve(user, original);
      const decoded = await readScore(file);
      if (!decoded.length) throw Error("No suitable guitar track found.");
      load(decoded);
      choose(0);
      from(1);
      to(decoded[0].bars.length);
    } catch (e) {
      warn(String(e));
    } finally {
      wait(false);
    }
  }
  async function commit(withPassage: boolean) {
    wait(true);
    warn("");
    try {
      const target = song ?? personalSong();
      const study = withPassage
        ? passage(
            { ...part, title: target.title },
            start,
            end,
            "clip-" + crypto.randomUUID(),
            tag,
            countRests,
            repeats,
          )
        : undefined;
      const change: Partial<Shelf> = {};
      if (!song) change.songs = [target];
      if (study) change.clips = [{ song: target.id, study }];
      if (
        cloud &&
        study &&
        new Blob([
          JSON.stringify({ song: target.id, study }).replace(/([,:])/g, "$1 "),
        ]).size >= 2000000
      )
        throw Error(
          "This passage exceeds the private library’s 2 MB record limit. Select a smaller range or save the original file only.",
        );
      if (cloud && source) {
        const id = await upload(user, source);
        change.files = [{ song: target.id, id, name: source.name }];
      }
      if (!save(change)) {
        if (change.files) await discardUpload(user, change.files[0].id);
        return;
      }
      fileSelected(undefined);
      if (!song) {
        select(target);
        showImport(false);
        filter(-1);
        search("");
        title("");
        artist("");
      }
      if (study) open(study);
      window.scrollTo(0, 0);
    } catch (e) {
      warn(String(e));
    } finally {
      wait(false);
    }
  }
  if (clip)
    return (
      <>
        {syncStatus}
        {error && <p role="alert">{error}</p>}
        <Trainer
          study={clip}
          back={() => open(undefined)}
          setup={shelf.setups[clip.id]}
          remember={(setup) => save({ setups: { [clip.id]: setup } })}
        />
      </>
    );

  if (song || importing)
    return (
      <>
        {!busy && (
          <Back
            go={() => {
              showImport(false);
              title("");
              artist("");
              fileSelected(undefined);
              select(undefined);
              load([]);
              warn("");
            }}
            title="Repertoire"
          />
        )}
        {song ? (
          <>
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
          </>
        ) : (
          <h1>Import Guitar Pro / MusicXML</h1>
        )}
        {syncStatus}
        <div className="panel">
          {song &&
            shelf.files
              .filter((x) => x.song === song.id)
              .map((x) => (
                <button
                  className="strip"
                  disabled={busy}
                  key={x.id}
                  onClick={() => void loadOriginal(x)}
                >
                  Open full score · {x.name}
                </button>
              ))}
          {song && (
            <>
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
                        {best(takes(rows).filter((a) => a.id === study.id)) ||
                          "—"}{" "}
                        BPM
                      </small>
                    </div>
                  </button>
                ))}
            </>
          )}
          <p>
            Import only a score you are authorized to use.{" "}
            {cloud
              ? "Saving uploads the complete file to your private account. Open it on another device to choose new measures."
              : "Guest passages stay here. Sign in before importing to save full files across devices."}{" "}
            Choose a six-, seven- or eight-string guitar part.
          </p>
          <label>
            Choose a Guitar Pro or MusicXML file · up to 5 MB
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
                fileSelected(undefined);
                warn("");
                try {
                  const parsed = await readScore(file);
                  if (!parsed.length)
                    throw Error("No suitable guitar track found.");
                  if (!song)
                    title(
                      parsed[0].title?.trim() && parsed[0].title !== "Untitled"
                        ? parsed[0].title
                        : file.name.replace(/\.[^.]+$/, ""),
                    );
                  choose(0);
                  from(1);
                  to(parsed[0].bars.length);
                  fileSelected(file);
                  load(parsed);
                } catch (e) {
                  warn(String(e));
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          <small>
            GP, GP3–5, GPX, XML, MusicXML or MXL. Guitar Pro and MXL require an
            internet connection.
          </small>
          {busy && <p role="status">Processing score…</p>}
          {part && (
            <>
              <div className="fields">
                {!song && (
                  <>
                    <label>
                      Song title
                      <input
                        value={name}
                        onChange={(e) => title(e.target.value)}
                      />
                    </label>
                    <label>
                      Artist (optional)
                      <input
                        value={by}
                        onChange={(e) => artist(e.target.value)}
                      />
                    </label>
                  </>
                )}
                <Select
                  name="Track"
                  values={parts.map((_, i) => i)}
                  labels={parts.map((x) => x.name)}
                  value={track}
                  set={(v) => {
                    choose(v);
                    from(1);
                    to(parts[v].bars.length);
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
              <div className="row">
                <button
                  onClick={() => {
                    from(1);
                    to(part.bars.length);
                  }}
                >
                  Whole track
                </button>
                <small>
                  {Math.max(0, end - start + 1)} of {part.bars.length} measures
                </small>
              </div>
              {graceCount > 0 && (
                <small>
                  {graceCount} grace attacks included · shown in small type
                </small>
              )}
              {adjusted.length > 0 && (
                <details open={adjusted.length <= 4}>
                  <summary>
                    Score adjustments · {adjusted.length} measures
                  </summary>
                  {adjusted.map(({ bar, measure }) => (
                    <p key={measure}>
                      M{measure} · {bar.problem ?? bar.warnings?.join(", ")}
                    </p>
                  ))}
                </details>
              )}
              {problems.length > 0 && (
                <>
                  <p role="alert">
                    Measure {problems[0].measure} · {problems[0].bar.problem}.
                    Select another range or count through unreadable measures.
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={countRests}
                      onChange={(e) =>
                        consent(
                          e.target.checked ? { part, start, end } : undefined,
                        )
                      }
                    />{" "}
                    Replace {problems.length} unreadable{" "}
                    {problems.length === 1 ? "measure" : "measures"} with
                    counted rests in this practice copy
                  </label>
                </>
              )}
              {part.bars.some((b) => b.repeat || b.startRepeat) && (
                <label>
                  <input
                    type="checkbox"
                    checked={repeats}
                    onChange={(e) => expand(e.target.checked)}
                  />
                  Play simple repeats and numbered endings
                </label>
              )}
              <small>
                Practice the whole track or select a range. Check positions
                against the original. Written order by default. Simple repeats
                only. Check navigation jumps, fingering, dynamics, bends,
                harmonic pitches and other effects in the original. The guide
                plays basic fret pitches and ties. Without explicit tab, string
                positions are estimates.
              </small>
              <div className="row">
                {source && cloud && (
                  <button
                    disabled={busy || (!song && !name.trim())}
                    onClick={() => void commit(false)}
                  >
                    Save full score only
                  </button>
                )}
                <button
                  className="primary"
                  disabled={
                    busy ||
                    (!song && !name.trim()) ||
                    (problems.length > 0 && !countRests)
                  }
                  onClick={() => void commit(true)}
                >
                  Save and practice
                </button>
              </div>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </>
    );
  return (
    <>
      <div className="between">
        <h1>Repertoire</h1>
        <button
          className="primary"
          onClick={() => {
            showImport(true);
            mark(Math.max(0, focus));
            warn("");
            title("");
            artist("");
            window.scrollTo(0, 0);
          }}
        >
          Import Guitar Pro / MusicXML
        </button>
      </div>
      {syncStatus}
      {shelf.files.length > 0 && (
        <details open>
          <summary>My scores · {shelf.files.length}</summary>
          {shelf.files.map((f) => {
            const target = all.find((x) => x.id === f.song);
            return (
              target && (
                <button
                  key={f.id}
                  className="strip"
                  onClick={() => {
                    select(target);
                    mark(target.groups[0]);
                    window.scrollTo(0, 0);
                  }}
                >
                  <div>
                    {target.title}
                    <small>
                      {f.name} · {target.artist}
                    </small>
                  </div>
                </button>
              )
            );
          })}
        </details>
      )}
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
        <summary>Add a song manually</summary>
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
            const added = personalSong();
            if (!save({ songs: [added, ...shelf.songs] })) return;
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
