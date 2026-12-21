import { useState, useEffect, useRef, useMemo } from "react";
import { Board } from "../board";
import { useProfile, Back, Select, Range } from "../common";
import { hz, note, board, harmony } from "../theory";
import { add } from "../store";
import { outputContext, useMic } from "../audio";
import {
  demonstration,
  course,
  challenge,
  credit,
  earHistory,
  recall,
  voices,
  type Sound,
  type ToneColor,
} from "./course";
function soundEngine(
  seq: Sound[],
  bpm: number,
  color: ToneColor,
  volume: number,
  drone?: number,
) {
  const ctx = outputContext(),
    bus = ctx.createGain(),
    dt = 60 / bpm;
  bus.gain.value = volume / 100;
  bus.connect(ctx.destination);
  let cursor = ctx.currentTime + 0.04;
  const start = cursor;
  function tone(n: number, begin: number, length: number, loud: number) {
    const partials =
      n >= 100 || color === "Neutral"
        ? [1]
        : color === "Piano"
          ? [1, 0.42, 0.18, 0.09]
          : [1, 0.29, 0.26, 0.1, 0.06];
    partials.forEach((v, i) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = hz(n) * (i + 1);
      gain.gain.setValueAtTime(0.00001, begin);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.00001, v * loud),
        begin + 0.009,
      );
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.00001, v * loud * (color === "Guitar" ? 0.07 : 0.32)),
        begin + length * 0.87,
      );
      gain.gain.linearRampToValueAtTime(0, begin + length);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(begin);
      osc.stop(begin + length + 0.01);
    });
  }
  for (const s of seq) {
    for (const n of s.notes)
      tone(
        n,
        cursor,
        n >= 100 ? 0.05 : (s.hold ?? s.beats) * dt * 0.95,
        0.24 / Math.sqrt(s.notes.length),
      );
    cursor += dt * s.beats;
  }
  if (drone !== undefined) tone(drone, start, cursor - start, 0.11);
  const end = Math.max(
    cursor,
    ...seq.map(
      (x, i) =>
        start +
        dt *
          (seq.slice(0, i).reduce((a, b) => a + b.beats, 0) +
            (x.hold ?? x.beats)),
    ),
  );
  return {
    done: () => ctx.currentTime >= end + 0.25,
    stop: () => bus.disconnect(),
  };
}
const label = (ns: number[]) => ns.map((n) => note(n, true)).join(" · ");
export default function Ear({ initial = -1 }: { initial?: number }) {
  const { rows } = useProfile(),
    history = earHistory(rows);
  const [unit, open] = useState(initial),
    [level, set] = useState(1),
    [reproduce, play] = useState(false),
    [seed, next] = useState(() => Math.floor(Math.random() * 1e8));
  const [bpm, speed] = useState(86),
    [color, timbre] = useState<ToneColor>("Guitar"),
    [limit, cap] = useState(4),
    [drone, hold] = useState(false);
  const [input, method] = useState("Touch");
  const groups = Array.from(
    new Set(history.map((x) => [x.unit, x.label, x.method].join("|"))),
  )
    .map((key) => {
      const rows = history.filter(
        (x) => [x.unit, x.label, x.method].join("|") === key,
      );
      return { ...recall(rows), last: rows.at(-1)!, key };
    })
    .sort((a, b) => a.due - b.due);
  const due = groups.filter((g) => g.due <= Date.now());
  function review() {
    const { last } = due[Math.floor(Math.random() * due.length)];
    open(last.unit);
    set(last.level);
    play(last.reproduce);
    method(last.method === "instrument" ? "Guitar" : "Touch");
    for (let i = 0; i < 200; i++) {
      const candidate = Math.floor(Math.random() * 1e8);
      if (
        challenge(last.unit, last.level, candidate, last.reproduce).label ===
        last.label
      ) {
        next(candidate);
        return;
      }
    }
    next(last.seed);
  }
  function enter(n: number) {
    open(n);
    next(Math.floor(Math.random() * 1e8));
    set(
      recall(
        history.filter(
          (x) =>
            x.unit === n &&
            x.method ===
              ([0, 1, 13, 15].includes(n)
                ? "touch"
                : n === 14
                  ? "tap"
                  : "recognition"),
        ),
      ).level,
    );
    play(false);
    method("Touch");
    window.scrollTo(0, 0);
  }
  if (unit < 0)
    return (
      <>
        <h1>Ear training</h1>
        <p>
          Hear the relationship, sing it back, then find it on the guitar. Start
          with a reference tone and build toward short transcriptions.
        </p>
        {due.length > 0 && (
          <button className="primary" onClick={review}>
            Review by ear · {due.length} due
          </button>
        )}
        {groups.length > 0 && (
          <details>
            <summary>
              {groups.filter((g) => g.due <= Date.now()).length} due · Auditory
              progress
            </summary>
            {groups.map((g) => (
              <div className="strip" key={g.key}>
                <div>
                  {course[g.last.unit][0]} · {g.last.label} · {g.last.method}
                  <small>
                    {g.mastered ? "Retained" : "Developing"} ·{" "}
                    {g.due <= Date.now()
                      ? "Due now"
                      : new Date(g.due).toLocaleDateString()}{" "}
                    · last {Math.round(g.last.score * 100)}%
                  </small>
                </div>
              </div>
            ))}
          </details>
        )}
        {course.map(([title, text], i) => (
          <button className="strip" key={title} onClick={() => enter(i)}>
            <b>{String(i + 1).padStart(2, "0")}</b>
            <div>
              {title}
              <small>{text}</small>
            </div>
          </button>
        ))}
      </>
    );
  return (
    <>
      <Back go={() => open(-1)} title="Ear training" />
      <h1>{course[unit][0]}</h1>
      <p>
        {course[unit][1]} {course[unit][2]}
      </p>
      <div className="fields">
        <Select name="Stage" values={[1, 2, 3]} value={level} set={set} />
        <Select name="Voice" values={voices} value={color} set={timbre} />
        <Range name="BPM" value={bpm} min={48} max={135} set={speed} />
        <Select
          name="Total plays"
          values={[1, 2, 3, 4, 8, 99]}
          value={limit}
          set={cap}
        />
        {![0, 1, 14, 15].includes(unit) && (
          <button aria-pressed={reproduce} onClick={() => play(!reproduce)}>
            Instrument challenge
          </button>
        )}
        {unit !== 14 && (
          <button aria-pressed={drone} onClick={() => hold(!drone)}>
            Tonic drone
          </button>
        )}
      </div>
      <Listening
        key={[seed, unit, level, reproduce].join()}
        {...{
          unit,
          level,
          seed,
          bpm,
          color,
          limit,
          drone,
          reproduce,
          input,
          method,
        }}
        next={(m) => {
          const prior = history.filter(
            (x) => x.unit === unit && x.method === m,
          );
          if (prior.length >= 2) set(recall(prior).level);
          next(Math.floor(Math.random() * 1e8));
        }}
      />
    </>
  );
}
function Listening({
  unit,
  level,
  seed,
  bpm,
  color,
  limit,
  drone,
  reproduce,
  input,
  method,
  next,
}: {
  unit: number;
  level: number;
  seed: number;
  bpm: number;
  color: ToneColor;
  limit: number;
  drone: boolean;
  reproduce: boolean;
  input: string;
  method: (x: string) => void;
  next: (m: string) => void;
}) {
  const { s, t } = useProfile(),
    q = useMemo(
      () => challenge(unit, level, seed, reproduce),
      [unit, level, seed, reproduce],
    );
  const [plays, count] = useState(0),
    [busy, lock] = useState(false),
    [notes, record] = useState<number[]>([]),
    [answer, choose] = useState(""),
    [grade, score] = useState<number>();
  const audio = useRef<ReturnType<typeof soundEngine> | null>(null),
    timer = useRef(0),
    start = useRef(0),
    first = useRef(0),
    guard = useRef(false);
  const [guide, showGuide] = useState(false);
  const [instruction, example] = demonstration(unit);
  const rhythm = q.kind === "tap",
    done = grade !== undefined,
    mic = input === "Guitar" && q.kind !== "identify" && !done;
  const expected = rhythm ? q.rhythm : q.answer;
  const channel = mic
    ? "instrument"
    : rhythm
      ? "tap"
      : q.kind === "identify"
        ? "recognition"
        : "touch";
  const dictate = unit === 12 && level === 2 && q.kind === "identify";
  const [path, write] = useState<string[]>([]);
  const numeralPool = harmony(q.root);
  const compared = dictate
    ? null
    : answer && answer !== q.correct
      ? challenge(unit, level, seed, false, q.options.indexOf(answer))
      : null;
  const pulse = useRef(bpm);
  const ready = plays > 0 && !busy && !done;
  const { frame, error } = useMic(mic, false, (ms, stamp) => {
    if (ready && !guard.current) capture(ms[0], stamp);
  });
  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      audio.current?.stop();
    },
    [],
  );
  function capture(n: number, when = performance.now()) {
    if (!ready || notes.length >= expected.length) return;
    if (!notes.length) first.current = when;
    record([
      ...notes,
      rhythm ? ((when - first.current) * pulse.current) / 60000 : n,
    ]);
  }
  function listen(seq: Sound[], test = false) {
    if (busy) return;
    if (test) {
      if (rhythm) {
        record([]);
        pulse.current = bpm;
      }
      count(plays + 1);
      if (!plays) start.current = Date.now();
    }
    guard.current = true;
    lock(true);
    let player: ReturnType<typeof soundEngine>;
    try {
      player = soundEngine(
        seq,
        bpm,
        color,
        s.volume,
        drone && test && !rhythm ? q.root - 12 : undefined,
      );
    } catch {
      guard.current = false;
      lock(false);
      count(plays);
      alert("Audio unavailable. Check your browser audio settings.");
      return;
    }
    audio.current = player;
    timer.current = window.setInterval(() => {
      if (player.done()) {
        player.stop();
        window.clearInterval(timer.current);
        guard.current = false;
        lock(false);
      }
    }, 30);
  }
  function submit(value = "") {
    if (!ready) return;
    const fraction = dictate
      ? q.correct.split(" → ").filter((x, i) => x === path[i]).length /
        q.example.length
      : q.kind === "identify"
        ? Number(value === q.correct)
        : rhythm
          ? expected.filter((x, i) => Math.abs(x - notes[i]) < 0.17).length /
            expected.length
          : credit(expected, notes);
    score(fraction);
    choose(value);
    // Missing/incorrect mic notes could be detection errors. Keep them out of learning history.
    if (mic && fraction < 1) return;
    add({
      type: "ear",
      value: {
        unit,
        level,
        method: channel,
        label: q.label,
        score: fraction,
        ms: Date.now() - start.current,
        seed,
        reproduce,
      },
    });
  }
  const asSound = (a: number[]) =>
    a.map((n, i) => ({
      notes: [rhythm ? q.root : n],
      beats: rhythm ? Math.max(0.1, (a[i + 1] ?? n + 1) - n) : 1,
    }));
  const available = board(t, 0, s.frets);
  return (
    <div className="panel">
      {!plays && (
        <>
          <button
            disabled={busy}
            onClick={() => {
              showGuide(true);
              listen(example);
            }}
          >
            Guided example
          </button>
          {guide && <p>{instruction}</p>}
        </>
      )}
      <h2>{q.title}</h2>
      <div className="row">
        <button
          className="primary"
          disabled={busy || (!done && plays >= limit)}
          onClick={() => listen(q.example, !done)}
        >
          {busy ? "Playing…" : plays ? "Replay" : "Listen"}
        </button>
        <small>
          {plays} / {limit} plays
        </small>
      </div>
      {q.kind !== "identify" && !done && (
        <>
          <Select
            name="Answer with"
            values={["Touch", "Guitar"]}
            value={input}
            set={(x) => {
              method(x);
              record([]);
            }}
          />
          {mic && (
            <p>
              {error ||
                (!frame
                  ? "Waiting for microphone…"
                  : busy
                    ? "Reference muted for assessment"
                    : "Listening · use headphones and separate repeated attacks.")}
            </p>
          )}
          {!mic && rhythm && (
            <button
              disabled={!ready}
              style={{ width: "100%", height: 112, touchAction: "none" }}
              onPointerDown={() => ready && capture(0)}
              onClick={(e) => {
                if (e.detail === 0) capture(0);
              }}
            >
              Tap the rhythm
            </button>
          )}
          {!mic && !rhythm && (
            <Board
              t={t}
              hi={s.frets}
              display="Hidden"
              onTap={(p) => {
                if (ready) {
                  capture(p.m);
                  listen([{ notes: [p.m], beats: 0.25 }]);
                }
              }}
            />
          )}
          {!rhythm &&
            expected.some((m) => !available.some((x) => x.m === m)) && (
              <p>
                This register exceeds your setup. Increase the fret count or use
                standard tuning.
              </p>
            )}
          <div className="row">
            <small>{notes.length} attacks</small>
            <button onClick={() => record([])}>Clear</button>
            <button disabled={!ready || !notes.length} onClick={() => submit()}>
              Check phrase
            </button>
          </div>
        </>
      )}
      {dictate && ready && (
        <>
          <p>{path.join(" → ") || "Enter one numeral per chord"}</p>
          <div className="row">
            {numeralPool.map((ch) => (
              <button
                key={ch.roman}
                disabled={path.length >= q.example.length}
                onClick={() => write([...path, ch.roman])}
              >
                {ch.roman}
              </button>
            ))}
            <button
              disabled={!path.length}
              onClick={() => write(path.slice(0, -1))}
            >
              Undo
            </button>
            <button
              disabled={path.length !== q.example.length}
              onClick={() => submit(path.join(" → "))}
            >
              Check progression
            </button>
          </div>
        </>
      )}
      {q.kind === "identify" && ready && !dictate && (
        <div className="row">
          {q.options.map((x) => (
            <button key={x} onClick={() => submit(x)}>
              {x}
            </button>
          ))}
        </div>
      )}
      {done && (
        <div aria-live="polite">
          <h3>
            {Math.round(grade * 100)}% ·{" "}
            {q.correct || (!rhythm && label(expected)) || "Timing"}
          </h3>
          <p>{q.why}</p>
          {dictate && (
            <button
              disabled={busy}
              onClick={() =>
                listen(
                  path.map((x) => ({
                    notes: numeralPool.find((ch) => ch.roman === x)!.tones,
                    beats: 1,
                  })),
                )
              }
            >
              Hear your progression
            </button>
          )}
          {compared && (
            <>
              <p>
                Compare with {answer} · {compared.why}
              </p>
              <button disabled={busy} onClick={() => listen(compared.example)}>
                Hear {answer}
              </button>
            </>
          )}
          {!rhythm &&
            notes.length > 0 &&
            notes.map((n, i) =>
              n === expected[i] ? null : (
                <small key={i}>
                  Attack {i + 1} · {Math.abs(n - expected[i])} semitones{" "}
                  {n > expected[i] ? "high" : "low"}{" "}
                </small>
              ),
            )}
          <p>
            Your answer ·{" "}
            {answer ||
              (rhythm
                ? notes
                    .map(
                      (n, i) =>
                        Math.round(
                          ((n - expected[i]) * 60000) / pulse.current,
                        ) + " ms",
                    )
                    .join(" / ")
                : label(notes))}
          </p>
          {input === "Guitar" && q.kind !== "identify" && grade < 1 && (
            <p>Check what the microphone heard. No penalty recorded.</p>
          )}
          <div className="row">
            {notes.length > 0 && (
              <>
                <button
                  disabled={busy}
                  onClick={() => listen(asSound(expected))}
                >
                  Expected
                </button>
                <button disabled={busy} onClick={() => listen(asSound(notes))}>
                  Your version
                </button>
              </>
            )}
            <button
              className="primary"
              onClick={() =>
                next(
                  input === "Guitar" && q.kind !== "identify"
                    ? "instrument"
                    : channel,
                )
              }
            >
              Next phrase
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
