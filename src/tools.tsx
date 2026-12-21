import { Clock, Diagnostics, SettingsView } from "./settings";
import { useState } from "react";
import { add } from "./store";
import { history, review, stats } from "./progress";
import {
  generate,
  defaults,
  groups,
  type Config,
  type Kind,
  line,
  label,
} from "./exercises";
import {
  board,
  note,
  scales,
  chords,
  intervals,
  names,
  harmony,
  closest,
  pc,
  major,
  transpose,
  invert,
  voicing,
  spell,
} from "./theory";
import { play } from "./audio";
import { Select, Listen, Region, useProfile } from "./common";
import { Board } from "./board";
import type { Run } from "./player";
const tools = [
  "Notes",
  "Scales",
  "Intervals",
  "Chords",
  "Triad inversions",
  "Arpeggios",
  "CAGED",
  "Circle of fifths",
  "Diatonic chords",
  "Progression builder",
  "Tuner",
  "Metronome",
];
const exercises: Kind[] = [
  "Locate a note",
  "Build scale",
  "Build interval",
  "Play chord",
  "Inversion",
  "Play arpeggio",
  "Chord tones",
  "Roman numeral",
  "Harmonize",
  "Target tones",
];
type Launch = { start: (r: Run) => void };
export default function Tools({
  page,
  start,
  go,
}: Launch & { page: number; go: (p: number) => void }) {
  const { rows, t, s } = useProfile(),
    past = history(rows);
  const recs = review(past),
    due = recs.filter((x) => x.due <= Date.now());
  const heat: Record<string, number> = {};
  for (const id of new Set(past.flatMap((x) => x.positions)))
    heat[id] = stats(past.filter((x) => x.positions.includes(id))).rate;
  if (page === 5) return <SettingsView />;
  if (page === 4)
    return (
      <>
        <h1>Progress</h1>
        <div className="panel">
          <div className="between">
            {[
              [past.length, "Attempts"],
              [Math.round(stats(past).rate * 100) + "%", "Accuracy"],
              [recs.filter((x) => x.mastered).length, "Mastered"],
              [
                (
                  past.reduce((a, x) => a + x.ms, 0) /
                  (past.length || 1) /
                  1000
                ).toFixed(1) + "s",
                "Mean response",
              ],
            ].map(([n, k]) => (
              <div key={k}>
                <h2>{n}</h2>
                <small>{k}</small>
              </div>
            ))}
          </div>
          <h3>Fretboard accuracy</h3>
          <small>
            Touch only · red to green · unmarked positions have no attempts
          </small>
          <Board t={t} hi={s.frets} heat={heat} />
          <h3>String accuracy</h3>
          <div className="row">
            {t.map((n, i) => {
              const a = past.filter((x) =>
                x.positions.some((id) => id.startsWith(6 - i + "-")),
              );
              return (
                <div key={i}>
                  {6 - i} · {note(n, true)}
                  <br />
                  <small>
                    {a.length ? Math.round(stats(a).rate * 100) + "%" : "—"}
                  </small>
                </div>
              );
            })}
          </div>
          <h3>Concepts</h3>
          {recs.map((x) => (
            <div key={x.last.concept} className="between">
              <div>
                {x.last.kind} · {note(x.last.config.root)}
                <br />
                <small>
                  {x.last.lesson || x.last.config.quality} · {x.streak} correct
                  in a row
                </small>
              </div>
              <b>
                {x.mastered ? "Mastered · " : ""}
                {Math.round(x.rate * 100)}%
              </b>
            </div>
          ))}
        </div>
        <h2>Recent attempts</h2>
        {!past.length && <p>Complete an exercise to start your history.</p>}
        {past
          .slice(-50)
          .reverse()
          .map((x, i) => (
            <button
              key={i}
              className="strip"
              onClick={() => start({ kind: x.kind, c: x.config, seed: x.seed })}
            >
              <b>{x.ok ? "✓" : "×"}</b>
              <div>
                {x.kind}
                <small>
                  {new Date(x.at).toLocaleString()} · {x.source} ·{" "}
                  {(x.ms / 1000).toFixed(1)}s · Replay
                </small>
              </div>
            </button>
          ))}
      </>
    );
  if (page === 2)
    return (
      <>
        <h1>Daily review</h1>
        <p>
          {due.length
            ? due.length +
              " concepts due. Start with the one that needs the most work."
            : "Nothing due today. Practice a previous concept or start a new one."}
        </p>
        {!!recs.length && (
          <button
            className="primary"
            onClick={() => {
              const queue = (due.length ? due : recs)
                .slice(0, 10)
                .map(({ last, level }) => ({
                  kind: last.kind,
                  c: { ...last.config, level },
                  concept: last.concept,
                }));
              start({ ...queue[0], queue });
            }}
          >
            Review {Math.min(10, due.length || recs.length)} concepts
          </button>
        )}
        {!recs.length && (
          <button className="primary" onClick={() => go(1)}>
            Start practice
          </button>
        )}
        {recs.map(({ last, rate, due, level }) => (
          <button
            className="strip"
            key={last.concept}
            onClick={() =>
              start({
                kind: last.kind,
                c: { ...last.config, level },
                concept: last.concept,
              })
            }
          >
            <div>
              {last.kind} · {note(last.config.root)}
              <small>
                {last.lesson || last.config.scale} · {Math.round(rate * 100)}%
                accuracy · Level {level}
              </small>
            </div>
            <b>
              {due <= Date.now() ? "Due now" : new Date(due).toLocaleString()}
            </b>
          </button>
        ))}
      </>
    );
  return <Workspace key={page} explore={page === 3} start={start} />;
}
const nums = (n: number) => Array.from({ length: n }, (_, i) => i);
function Workspace({ explore, start }: Launch & { explore: boolean }) {
  const { s, t, rows } = useProfile();
  const [c, change] = useState({ ...defaults, hi: Math.min(12, s.frets) }),
    [kind, pick] = useState<Kind>("Name the note"),
    [tool, open] = useState(tools[1]),
    [song, write] = useState<number[][]>([]),
    [display, show] = useState("Notes"),
    [name, title] = useState(""),
    [msg, tell] = useState("");
  const set = (p: Partial<Config>) => {
    change({ ...c, ...p });
    tell("");
  };
  const saves = rows.flatMap((e) =>
    e.data.type === "save" && !!e.data.value.tool === explore
      ? [e.data.value]
      : [],
  );
  const i = tools.indexOf(tool),
    r = 48 + c.root,
    sc = scales[c.scale],
    ch = chords[c.quality],
    iv = c.inv;
  const formula =
    i === 0
      ? nums(12)
      : i === 1
        ? sc
        : i === 2
          ? [0, c.interval]
          : i === 4 || i === 6
            ? chords["Major triad"]
            : ch;
  const tones = invert(
    transpose(formula, r),
    [3, 4, 5].includes(i) ? iv % formula.length : 0,
  );
  const p = board(t, c.lo, c.hi, c.strings);
  const shape = [3, 4].includes(i) ? voicing(p, tones) : undefined;
  const is = (list: readonly Kind[]) => list.includes(kind);
  const harmonyExercise =
    is(groups.Harmony) ||
    is(["Target tones", "Chord sequence", "Connect voicings"]);
  const useScale = is(groups.Scales) || kind === "Echo melody";
  const useChord =
    is(groups.Chords) || is(["Finish arpeggio", "Play arpeggio"]);
  const useInterval = is(groups.Intervals) || kind === "Echo intervals";
  const useKey = !is([
    "Name the note",
    "Same pitch",
    "String gap",
    "Octaves",
    "Measure interval",
    "Build interval",
    "Play interval",
    "Invert interval",
  ]);
  const qualities =
    kind === "Build triad" || kind === "Triad quality"
      ? ["Major triad", "Minor", "Diminished", "Augmented"]
      : kind === "Build seventh"
        ? ["Maj7", "m7", "7", "m7♭5", "dim7", "mMaj7"]
        : Object.keys(chords);
  const spelling = spell(r, formula, [3, 5].includes(i) ? c.quality : "");
  const diatonic = harmony(r, c.scale === "Natural minor" ? sc : major);
  const seq = [3, 4].includes(i)
    ? [shape?.map((x) => x.m) || tones]
    : line(tones);
  const launch = () => {
    const k = explore
      ? i >= 7 && song.length
        ? "Chord sequence"
        : exercises[i]
      : kind;
    const config = explore
      ? {
          ...c,
          quality: [4, 6].includes(i) ? "Major triad" : c.quality,
          song: i >= 7 ? song : [],
        }
      : c;
    try {
      generate(k, config, t, 100);
      start({ kind: k, c: config });
    } catch (e) {
      tell(String(e));
    }
  };
  return (
    <>
      <h1>{explore ? "Explore" : "Custom practice"}</h1>
      <div className="panel">
        {explore ? (
          <Select
            name="Tool"
            values={tools}
            value={tool}
            set={(x) => {
              open(x);
              if (tools.indexOf(x) >= 7 && c.scale !== "Natural minor")
                set({ scale: "Major" });
              tell("");
            }}
          />
        ) : (
          <label>
            Exercise
            <select
              value={kind}
              onChange={(e) => {
                const k = e.target.value as Kind;
                pick(k);
                set({
                  quality: k === "Build seventh" ? "Maj7" : "Major triad",
                  scale: "Major",
                  inv: 0,
                  shuffleIntervals: false,
                  shuffleChords: false,
                });
              }}
            >
              {Object.entries(groups).map(([group, a]) => (
                <optgroup key={group} label={group}>
                  {a.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        {explore && i >= 10 ? (
          i === 10 ? (
            <Diagnostics />
          ) : (
            <Clock />
          )
        ) : (
          <>
            <div className="fields">
              {(explore || useKey) && (
                <Select
                  name="Key"
                  value={c.root}
                  values={nums(12)}
                  labels={names}
                  set={(root) => set({ root })}
                />
              )}
              {(explore ? i === 1 || i >= 7 : useScale || harmonyExercise) && (
                <Select
                  name="Scale"
                  value={c.scale}
                  values={
                    (explore ? i >= 7 : harmonyExercise)
                      ? ["Major", "Natural minor"]
                      : Object.keys(scales)
                  }
                  set={(scale) => set({ scale })}
                />
              )}
              {(explore ? [3, 5].includes(i) : useChord) && (
                <Select
                  name="Chord"
                  values={explore ? Object.keys(chords) : qualities}
                  value={c.quality}
                  set={(quality) => set({ quality })}
                />
              )}
              {(explore ? i === 2 : useInterval) && (
                <Select
                  name="Interval"
                  values={nums(22).slice(1)}
                  labels={intervals.slice(1)}
                  value={c.interval}
                  set={(interval) => set({ interval })}
                />
              )}
              {(explore
                ? [3, 4, 5].includes(i)
                : is(["Voice a chord", "Play chord", "Play arpeggio"])) && (
                <Select
                  name="Inversion"
                  values={nums(i === 4 ? 3 : ch.length)}
                  value={iv % (i === 4 ? 3 : ch.length)}
                  set={(inv) => set({ inv })}
                />
              )}
              {explore && i < 7 && (
                <Select
                  name="Overlay"
                  values={["Notes", "Degrees", "Intervals"]}
                  value={display}
                  set={show}
                />
              )}
              {!explore && (
                <>
                  <Select
                    name="Difficulty"
                    value={c.level}
                    values={[1, 2, 3]}
                    set={(level) => set({ level })}
                  />
                  <Select
                    name="Seconds per question"
                    value={c.timer}
                    values={[0, 10, 20, 30, 60]}
                    set={(timer) => set({ timer })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={c.exact}
                      onChange={(e) => set({ exact: e.target.checked })}
                    />
                    Exact octave where applicable
                  </label>
                  {useKey && (
                    <label>
                      <input
                        type="checkbox"
                        checked={c.random}
                        onChange={(e) => set({ random: e.target.checked })}
                      />
                      Vary key
                    </label>
                  )}
                  {useInterval && (
                    <label>
                      <input
                        type="checkbox"
                        checked={c.shuffleIntervals}
                        onChange={(e) =>
                          set({ shuffleIntervals: e.target.checked })
                        }
                      />
                      Vary intervals by level
                    </label>
                  )}
                  {useChord && (
                    <label>
                      <input
                        type="checkbox"
                        checked={c.shuffleChords}
                        onChange={(e) =>
                          set({ shuffleChords: e.target.checked })
                        }
                      />
                      Vary chord qualities
                    </label>
                  )}
                </>
              )}
              {(!explore || i < 7) && <Region c={c} set={set} />}
            </div>
            {explore && i < 7 && (
              <>
                <div className="row">
                  <Listen seq={seq} />
                  <b>{i === 0 ? label(tones) : spelling.join(" · ")}</b>
                </div>
                {i === 6 ? (
                  <Caged c={c} />
                ) : (
                  <>
                    {[3, 4].includes(i) && (
                      <p>
                        {shape
                          ? "Low to high • " +
                            label(
                              shape.map((x) => x.m),
                              true,
                            )
                          : "No compact grip here. Showing individual chord tones."}
                      </p>
                    )}
                    <Board
                      {...c}
                      t={t}
                      display={display}
                      root={r}
                      tones={transpose(formula, r)}
                      labels={i === 0 ? undefined : spelling}
                      selected={
                        [3, 4].includes(i) ? shape?.map((x) => x.id) : []
                      }
                      only={[3, 4].includes(i) && !!shape}
                    />
                    {display === "Intervals" && (
                      <small>Semitones above the root, modulo twelve</small>
                    )}
                  </>
                )}
              </>
            )}
            {explore && i >= 7 && (
              <>
                {i === 7 && (
                  <div className="circle">
                    {nums(12).map((k) => (
                      <button
                        key={k}
                        style={{
                          left: 50 + 41 * Math.sin((Math.PI * k) / 6) + "%",
                          top: 50 - 41 * Math.cos((Math.PI * k) / 6) + "%",
                        }}
                        aria-pressed={c.root === pc(k * 7)}
                        onClick={() => {
                          set({ root: pc(k * 7) });
                          play([transpose(major.slice(0, 1), 48 + pc(k * 7))]);
                        }}
                      >
                        {note(k * 7)}
                        <small>{note(k * 7 + 9)}m</small>
                      </button>
                    ))}
                    <strong>Fifths</strong>
                  </div>
                )}
                <p>
                  Tap a diatonic chord to hear it and add it to your
                  progression.
                </p>
                <div className="row">
                  {diatonic.map((a) => (
                    <button
                      key={a.roman}
                      onClick={() => {
                        play([a.tones]);
                        write([...song, a.tones]);
                      }}
                    >
                      {a.roman} · {note(a.tones[0])} {a.q}
                    </button>
                  ))}
                </div>
                {i === 9 && (
                  <div className="row">
                    <Select
                      name="Additional chord on selected root"
                      values={Object.keys(chords)}
                      value={c.quality}
                      set={(quality) => set({ quality })}
                    />
                    <button
                      onClick={() => {
                        const v = transpose(ch, r);
                        write([...song, v]);
                        play([v]);
                      }}
                    >
                      Add {note(r)} {c.quality}
                    </button>
                  </div>
                )}
                {song.length > 0 && (
                  <>
                    <div className="row">
                      {song.map((a, k) => (
                        <button key={k} onClick={() => play([a])}>
                          {label(a, true)}
                          {k > 0 && (
                            <small>
                              {a
                                .map((n, j) =>
                                  song[k - 1][j] === undefined
                                    ? "new"
                                    : n - song[k - 1][j],
                                )
                                .join(" / ")}
                            </small>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="row">
                      <button
                        disabled={song.some((v) => v.length !== song[0].length)}
                        onClick={() =>
                          write(
                            song.reduce<number[][]>(
                              (a, b) => [
                                ...a,
                                a.length ? closest(a.at(-1)!, b) : b,
                              ],
                              [],
                            ),
                          )
                        }
                      >
                        Minimize movement
                      </button>
                      <button onClick={() => write(song.slice(0, -1))}>
                        Undo chord
                      </button>
                      <Listen seq={song} />
                    </div>
                    <small>
                      Numbers show semitone movement per voice. Automatic
                      movement requires equal voice counts.
                    </small>
                    <Clock song={song} />
                  </>
                )}
              </>
            )}
            <button className="primary" onClick={launch}>
              {explore ? "Practice this" : "Start practice"}
            </button>
            {msg && <p role="alert">{msg}</p>}
            <div className="row">
              <input
                aria-label="Preset name"
                placeholder="Preset name"
                maxLength={70}
                value={name}
                onChange={(e) => title(e.target.value)}
              />
              <button
                disabled={!name.trim()}
                onClick={() => {
                  add({
                    type: "save",
                    value: {
                      config: c,
                      kind,
                      name,
                      song,
                      tool: explore ? tool : "",
                    },
                  });
                  title("");
                }}
              >
                Save setup
              </button>
            </div>
            {saves.length > 0 && (
              <div className="row">
                {saves.map((x, k) => (
                  <button
                    key={k}
                    onClick={() => {
                      change(x.config);
                      pick(x.kind);
                      write(x.song);
                      if (x.tool) open(x.tool);
                    }}
                  >
                    {x.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
function Caged({ c }: { c: Config }) {
  const { t, s } = useProfile();
  if (s.tuning !== "Standard")
    return <p>Choose standard tuning in Settings to use these five frames.</p>;
  const shapes = [
    [0, [-1, 3, 2, 0, 1, 0]],
    [9, [-1, 0, 2, 2, 2, 0]],
    [7, [3, 2, 0, 0, 0, 3]],
    [4, [0, 2, 2, 1, 0, 0]],
    [2, [-1, -1, 0, 2, 3, 2]],
  ] as const;
  const ids = shapes.flatMap(([n, a]) =>
    a.flatMap((f, j) =>
      f < 0 ? [] : [0, 12].map((d) => 6 - j + "-" + (f + pc(c.root - n) + d)),
    ),
  );
  return (
    <>
      <p>
        {shapes.map(([n]) => note(n) + " frame +" + pc(c.root - n)).join(" · ")}
      </p>
      <Board {...c} t={t} root={c.root} selected={ids} only />
    </>
  );
}
