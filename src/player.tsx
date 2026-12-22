import { useEffect, useMemo, useState } from "react";
import { generate, check, type Config, type Kind, label } from "./exercises";
import { Board } from "./board";
import { Back, Listen, Select, useProfile } from "./common";
import { add } from "./store";
import { play, useMic } from "./audio";
import { note, type Pos } from "./theory";
import { history, completed } from "./progress";
export type Run = {
  kind: Kind;
  c: Config;
  lesson?: string;
  seed?: number;
  concept?: string;
  queue?: Run[];
};
export function Player({
  run,
  back,
  finish,
}: {
  run: Run;
  back: () => void;
  finish: () => void;
}) {
  const { t, rows } = useProfile();
  const [index, move] = useState(0);
  const { kind, c: config, lesson = "", concept } = run.queue?.[index] ?? run;
  const c = useMemo(
    () =>
      lesson && index > 0
        ? {
            ...config,
            random: lesson !== "naturals",
            root: lesson === "naturals" ? [0, 2, 7, 9][index % 4] : config.root,
            level: Math.min(3, index + 1),
          }
        : config,
    [lesson, index, config],
  );
  const [session] = useState(() => crypto.randomUUID()),
    [seed, setSeed] = useState(
      () => run.seed ?? Math.floor(Math.random() * 1e9),
    );
  const [mode, modeSet] = useState(
      () => localStorage.getItem("fw-answer-mode") || "Touch",
    ),
    [success, win] = useState(0);
  const q = useMemo(() => {
    try {
      return generate(kind, c, t, seed);
    } catch {
      return null;
    }
  }, [kind, c, t, seed]);
  if (!q)
    return (
      <>
        <Back go={back} />
        <h2>No playable answer in this region</h2>
        <p>Include more strings, widen the fret range or choose another key.</p>
      </>
    );
  const pass = run.queue
    ? success >= run.queue.length
    : lesson
      ? completed(history(rows), lesson)
      : success >= 10;
  return (
    <>
      <div className="between">
        <Back go={back} />
        <small>
          {run.queue
            ? "Review " + (index + 1) + " / " + run.queue.length
            : lesson
              ? "Lesson check"
              : "Practice"}{" "}
          · {success} correct
        </small>
      </div>
      <Round
        key={seed}
        {...{
          q,
          c,
          session,
          lesson,
          seed,
          mode,
          modeSet: (v: string) => {
            localStorage.setItem("fw-answer-mode", v);
            modeSet(v);
          },
          pass,
          finish,
          concept,
        }}
        correct={() => win((n) => n + 1)}
        next={() => {
          if (lesson) move(index + 1);
          if (run.queue && success > index) {
            if (pass) return finish();
            move(index + 1);
            modeSet("Touch");
          }
          setSeed((n) => (Math.imul(n, 1664525) + 1013904223) >>> 0);
        }}
      />
    </>
  );
}
function Round({
  q,
  c,
  session,
  lesson,
  seed,
  mode,
  modeSet,
  correct,
  next,
  pass,
  finish,
  concept,
}: {
  q: ReturnType<typeof generate>;
  c: Config;
  session: string;
  lesson: string;
  seed: number;
  mode: string;
  modeSet: (v: string) => void;
  correct: () => void;
  next: () => void;
  pass: boolean;
  finish: () => void;
  concept?: string;
}) {
  const { t, s } = useProfile(),
    [chosen, choose] = useState<Pos[]>([]),
    [heard, hear] = useState<number[]>([]),
    [step, advance] = useState(0),
    [message, say] = useState(""),
    [hint, reveal] = useState(false),
    [start, restart] = useState(Date.now),
    [time, tick] = useState(c.timer);
  const [wrong, mark] = useState<string[]>([]);
  const [used, track] = useState<string[]>([]);
  const done = message === "Correct",
    mic = mode !== "Touch",
    chord = q.format === "chord",
    seq = q.format === "sequence";
  const canMic = !q.cross && q.format !== "choice" && !q.positions.length;
  const { frame, error } = useMic(mic && canMic, mode === "Chord mic", (ms) => {
    if (done || (c.timer && time === 0)) return;
    if (seq) {
      submit(ms, []);
      return;
    }
    if (mode === "Chord mic") {
      hear(ms);
      submit(ms, []);
    } else {
      const a = [...heard, ...ms];
      hear(a);
      submit(a, []);
    }
  });
  function record(ok: boolean, ids: string[]) {
    add({
      type: "attempt",
      value: {
        kind: q.kind,
        concept:
          concept ??
          (lesson || q.kind) +
            "/" +
            c.scale +
            "/" +
            c.quality +
            "/" +
            c.interval +
            "/" +
            c.root +
            (c.song?.length
              ? "/" +
                c.song
                  .map((a) => a.join("."))
                  .join("-")
                  .slice(0, 100)
              : ""),
        lesson,
        session,
        ok,
        seed,
        ms: Date.now() - start,
        source: mic ? "audio" : "touch",
        positions: mic
          ? []
          : ids.length
            ? [...used, ...ids]
            : q.show.map((x) => x.id),
        config: c,
      },
    });
    restart(Date.now());
  }
  function submit(ms: number[], ids: string[], option?: string) {
    if (c.timer && time === 0) return;
    const result =
      q.cross &&
      used.length &&
      ids[0]?.split("-")[0] === used.at(-1)?.split("-")[0]
        ? "Change strings"
        : option !== undefined
          ? option === q.answer
            ? "Correct"
            : "Try again"
          : check(q, ms, step, ids);
    if (result === "Correct" && step + 1 < q.targets.length) {
      track([...used, ...ids]);
      advance(step + 1);
      choose([]);
      hear([]);
      say("");
      return;
    }
    if (result === "Correct") {
      if (!hint) {
        record(true, ids);
        correct();
      }
      say("Correct");
    } else {
      if (
        !hint &&
        !mic &&
        !result.startsWith("Missing") &&
        result !== "Keep going"
      )
        record(false, ids);
      if (option) mark([...wrong, option]);
      say(result);
    }
  }
  function clear() {
    choose([]);
    hear([]);
    say("");
    tick(c.timer);
    restart(Date.now());
  }
  useEffect(() => {
    if (!done && c.timer > 0 && time > 0) {
      const id = setTimeout(() => {
        tick(time - 1);
        if (time === 1) {
          say("Time is up • Try again");
          if (!hint && !mic) record(false, []);
        }
      }, 1000);
      return () => clearTimeout(id);
    }
  }, [time, done]);
  useEffect(() => {
    if (done && mic && !pass) {
      const id = setTimeout(next, 1500);
      return () => clearTimeout(id);
    }
  }, [done, mic, pass]);
  const tap = (x: Pos) => {
    if (done || mic || q.format === "choice") return;
    play([[x.m]]);
    if (seq) {
      choose([x]);
      submit([x.m], [x.id]);
      return;
    }
    say("");
    choose(
      chosen.includes(x) || chosen.some((y) => y.id === x.id)
        ? chosen.filter((y) => y.id !== x.id)
        : [...chosen.filter((y) => !chord || y.s !== x.s), x],
    );
  };
  return (
    <div className="panel practice">
      <div className="between">
        <b className="eyebrow">
          {lesson ? "Applied check" : q.kind}{" "}
          {c.timer > 0 && " · " + time + "s"}
        </b>
        {canMic && (
          <Select
            name="Input"
            values={
              chord
                ? ["Touch", "Chord mic", "Single notes"]
                : ["Touch", "Single notes"]
            }
            value={mode}
            set={(x) => {
              modeSet(x);
              if (!done) clear();
            }}
          />
        )}
      </div>
      <h2>{q.title}</h2>
      <div className="row">
        {q.sound.length > 0 && <Listen seq={q.sound} />}{" "}
        {!done && <button onClick={() => reveal(true)}>Hint</button>}
        <small>
          {q.targets.length > 1 &&
            "Step " + (step + 1) + " / " + q.targets.length + " · "}
          {q.format !== "choice" && (q.exact ? "Exact pitches" : "Any octave")}
        </small>
      </div>
      {hint && !done && <p>{q.hint} · Guided round, no credit</p>}
      {mic && (
        <p>
          {error ||
            (!frame
              ? "Waiting for microphone…"
              : frame.peak > 0.995
                ? "Clipping • reduce gain"
                : frame.level < s.threshold
                  ? "Too quiet to evaluate"
                  : frame.tones
                      .map((x) => note(x.m, true) + " " + x.cents + "¢")
                      .join(" · ") || "Listening…")}{" "}
          {heard.length > 0 && " / " + label(heard, true)}
        </p>
      )}
      {(q.show.length > 0 || q.format !== "choice") && (
        <Board
          t={t}
          {...c}
          selected={[...q.show, ...chosen].map((x) => x.id)}
          display={
            q.format === "choice" || (q.ear && !done) ? "Hidden" : "Notes"
          }
          onTap={tap}
          feedback={done ? "#baf678" : message ? "#ff9983" : ""}
        />
      )}
      {q.format === "choice" ? (
        <div className="row answers">
          {q.options.map((x) => (
            <button
              key={x}
              disabled={done || wrong.includes(x)}
              className={
                done && x === q.answer
                  ? "primary"
                  : wrong.includes(x)
                    ? "wrong"
                    : ""
              }
              onClick={() => submit([], [], x)}
            >
              {x}
            </button>
          ))}
        </div>
      ) : (
        !done &&
        !seq && (
          <div className="row">
            {!mic && (
              <button
                className="primary"
                disabled={!chosen.length}
                onClick={() =>
                  submit(
                    chosen.map((y) => y.m),
                    chosen.map((y) => y.id),
                  )
                }
              >
                Check answer
              </button>
            )}
            <button onClick={clear}>Clear</button>
            {chord && !mic && <small>One note per string</small>}
          </div>
        )
      )}
      <div aria-live="polite">
        {message && <h3>{message}</h3>}
        {done && <p>{q.why}</p>}
      </div>
      <div className="row">
        {done && pass && (
          <button className="primary" onClick={finish}>
            {lesson ? "Finish lesson" : "Finish session"}
          </button>
        )}
        {done ? (
          <button className={pass ? "" : "primary"} onClick={next}>
            Next question →
          </button>
        ) : (
          <>
            {message && <button onClick={clear}>Retry</button>}
            <button className="bare" onClick={next}>
              Skip
            </button>
          </>
        )}
      </div>
    </div>
  );
}
