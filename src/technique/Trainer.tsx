import { note } from "../theory";
import { Hands } from "./Hands";
import { cyclesOf } from "./ornaments";
import type { PracticeSetup } from "../repertoire/library";
import { useEffect, useRef, useState, useMemo } from "react";
import { add } from "../store";
import { Board } from "../board";
import { useMic } from "../audio";
import { Back, Select, Range, useProfile } from "../common";
import { timeline, type Study } from "./score";
import { schedule } from "./transport";
import {
  assess,
  accurate,
  advance,
  best,
  modes,
  reliable,
  separated,
  timeOnly,
  records,
  takes,
  type Grade,
  type Hit,
  type Mode,
  type Result,
  type Take,
} from "./training";
import { Tab } from "./Tab";
import { families } from "./library";

export function Trainer({
  study,
  back,
  minutes,
  next,
  setup,
  remember,
}: {
  study: Study;
  back: () => void;
  minutes?: number;
  next?: () => void;
  setup?: PracticeSetup;
  remember?: (value: PracticeSetup) => void;
}) {
  const { s, t, rows } = useProfile();
  const [session] = useState(() => crypto.randomUUID());
  const [state, set] = useState({
    bpm: setup?.bpm ?? study.bpm,
    wins: 0,
    errors: 0,
    round: 0,
  });
  const [target, goal] = useState(
      setup?.target ?? Math.min(240, study.bpm + 40),
    ),
    [division, divide] = useState(study.sub),
    [shift, move] = useState(0);
  const [first, from] = useState(setup?.first ?? 0),
    [last, to] = useState(setup?.last ?? study.bars.length - 1);
  const [startNote, trimHead] = useState(setup?.startNote ?? 0),
    [endNote, trimTail] = useState(
      setup?.endNote ?? study.bars[last].length - 1,
    );
  const [timing, tapOnly] = useState(false);
  const [needed, requireWins] = useState(setup?.needed ?? 3),
    [increment, inc] = useState(setup?.increment ?? 3),
    [mode, choose] = useState<Mode>(setup?.mode ?? "Ladder");
  const [count, countIn] = useState(setup?.count ?? 4),
    [rest, pause] = useState(setup?.rest ?? 2),
    [click, met] = useState(setup?.click ?? true),
    [accent, strong] = useState(setup?.accent ?? true);
  const [show, neck] = useState(false),
    [loop, repeat] = useState(setup?.loop ?? true),
    [mic, listen] = useState(false),
    [latency, offset] = useState(100),
    [handsFree, auto] = useState(false);
  const [phase, stage] = useState<
    "idle" | "listen" | "play" | "rate" | "break"
  >("idle");
  const [index, highlight] = useState(-1),
    [cue, prompt] = useState(""),
    [result, report] = useState<Result>(),
    [seconds, time] = useState(0);
  const hits = useRef<Hit[]>([]),
    transport = useRef<ReturnType<typeof schedule> | null>(null);
  const animation = useRef(0),
    demo = useRef(false),
    until = useRef(0),
    attemptStart = useRef(0);
  const recent = takes(rows),
    mine = recent.filter((x) => x.id === study.id && x.division === division);
  const sessionTakes = recent.filter((x) => x.session === session);
  const slow = mode === "Contrast" && state.round % 2 === 0;
  const bpm = slow ? Math.max(30, Math.round(state.bpm * 0.7)) : state.bpm;
  const plan = useMemo(
    () =>
      timeline(study, bpm, division, first, last, shift, startNote, endNote),
    [study, bpm, division, first, last, shift, startNote, endNote],
  );
  const burst = mode === "Burst";
  const [repeats, repeatCount] = useState(setup?.repeats ?? 1);
  const setupKey = JSON.stringify({
    startNote,
    endNote,
    bpm: state.bpm,
    target,
    first,
    last,
    mode,
    needed,
    increment,
    count,
    rest,
    click,
    accent,
    loop,
    repeats,
  });
  const prior = useRef(setupKey);
  useEffect(() => {
    if (remember && prior.current !== setupKey) {
      prior.current = setupKey;
      remember(JSON.parse(setupKey));
    }
  }, [remember, setupKey]);
  const [endurance, build] = useState(0);
  useEffect(() => {
    build(0);
    set((old) => ({ ...old, wins: 0, round: 0, errors: 0 }));
  }, [first, last, startNote, endNote, division, shift, mode, repeats]);
  const cycles =
    mode === "Endurance"
      ? Math.min(8, 2 + Math.floor(endurance / needed))
      : burst
        ? 1
        : repeats;
  const length = burst ? Math.min(plan.duration, 2 * plan.beat) : plan.duration;
  const events = useMemo(
    () => cyclesOf(plan.events, length, cycles),
    [plan, length, cycles],
  );
  const duration = length * cycles;
  const nps =
    (events.reduce(
      (a, x) =>
        a +
        (x.event.kind === "strike"
          ? x.event.notes.filter((n) => !n.continued).length
          : 0),
      0,
    ) *
      1000) /
    duration;
  const poly = events.some((x) => x.event.notes.length > 1);
  const marked = events.some(
    (e) =>
      e.event.notes.some((n) => n.marks?.length) ||
      Math.abs((e.pulseMs ?? plan.beat) - plan.beat) > 0.01,
  );
  const canAdvance = !marked && separated(events, plan.step) && !timing;
  const eligible = timing
    ? events.length <= 256
    : !marked && (canAdvance || reliable(events, plan.step));
  const peaks = records(mine);
  const activeMic = mic && eligible && phase !== "listen";
  const { frame, error } = useMic(
    activeMic,
    poly && !timing,
    (notes, stamp) => {
      const tr = transport.current;
      if (!tr || demo.current) return;
      const ms = tr.elapsed() - (performance.now() - stamp);
      if (ms >= events[0].ms + latency - 180 && ms < duration + latency + 180)
        hits.current.push({ notes, ms });
    },
    timing ? "timing" : poly ? "standard" : "fast",
  );
  const signal = useRef(false);
  signal.current = !!frame && !error;
  const verifiedRate = useRef(false);
  verifiedRate.current = !!frame && [16000, 44100, 48000].includes(frame.rate);
  const wrong =
    !study.source?.tuning &&
    (s.tuning !== study.tuning ||
      events.some((e) =>
        e.event.notes.some(
          (n) => n.f > s.frets || ("KA".includes(n.hand) && n.f + 12 > s.frets),
        ),
      ));
  const locked = phase !== "idle";
  const played = sessionTakes.reduce((a, x) => a + x.ms, 0);
  const origin = study.source?.first ?? 1;
  const playingBar = events[index]?.bar ?? first;
  const countLabel = (study.meter[0] * study.sub) / division;
  const delta = mode === "Burst" ? Math.max(3, rest) : rest;
  function preset(style: "light" | "score" | "long") {
    const light = style === "light",
      bpm = light ? Math.round(study.bpm * 0.75) : study.bpm;
    choose("Manual");
    from(0);
    trimHead(0);
    const final = light ? 0 : study.bars.length - 1;
    to(final);
    trimTail(study.bars[final].length - 1);
    repeatCount(style === "long" ? 4 : 1);
    repeat(false);
    divide(study.sub);
    move(0);
    set({ bpm, errors: 0, wins: 0, round: 0 });
    goal(Math.max(target, bpm));
    report(undefined);
  }
  function silence() {
    cancelAnimationFrame(animation.current);
    transport.current?.stop();
    transport.current = null;
  }
  function stop() {
    silence();
    stage("idle");
    highlight(-1);
    prompt("");
  }
  useEffect(() => () => silence(), []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden && phase !== "rate") stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [phase]);
  function rate(grade: Grade, r = result) {
    const take: Take = {
      id: study.id,
      group: study.group,
      bpm,
      division,
      nps,
      ms: duration,
      grade,
      shift,
      first,
      last,
      mode,
      startNote,
      endNote,
      cycles,
      full:
        startNote === 0 &&
        endNote === study.bars[last].length - 1 &&
        !burst &&
        first === 0 &&
        last === study.bars.length - 1,
      session,
      result: r,
    };
    add({ type: "technique", value: take });
    const updated = advance(state, grade, mode, target, increment, needed);
    set(updated);
    if (grade === "clean" || grade === "audio") build((n) => n + 1);
    if (
      !loop ||
      grade === "tense" ||
      grade === "uncertain" ||
      (minutes && played + duration >= minutes * 60000)
    ) {
      stop();
      return;
    }
    until.current = performance.now() + delta * 1000;
    stage("break");
  }
  function begin(guide: boolean) {
    silence();
    demo.current = guide;
    hits.current = [];
    report(undefined);
    let tr: ReturnType<typeof schedule>;
    try {
      tr = schedule(
        { ...plan, events, duration },
        guide,
        count,
        click,
        accent,
        s.volume,
      );
    } catch {
      prompt("Playback unavailable. Check your audio settings.");
      return;
    }
    transport.current = tr;
    stage(guide ? "listen" : "play");
    attemptStart.current = performance.now();
    let current = 0;
    function tick() {
      const ms = tr.elapsed() + 0.001; // Tolerate floating-point rounding at exact onsets (one microsecond).
      if (ms < events[0].ms) {
        prompt(ms < -90 ? "Count in · " + Math.ceil(-ms / plan.beat) : "Ready");
        highlight(-1);
      } else if (ms < duration) {
        while (current + 1 < events.length && events[current + 1].ms <= ms)
          current++;
        highlight(current % (events.length / cycles));
        prompt(
          (guide ? "Listen" : "Play") +
            " · " +
            (Math.floor(current / (events.length / cycles)) + 1) +
            " / " +
            cycles,
        );
      } else if (!guide && activeMic && ms < duration + latency + 300) {
        prompt("Checking…");
      } else {
        silence();
        highlight(-1);
        prompt("");
        if (guide) {
          stage("idle");
          return;
        }
        const r =
          activeMic && signal.current
            ? (timing ? timeOnly : assess)(
                events,
                hits.current,
                latency,
                plan.step,
              )
            : undefined;
        report(r);
        if (
          r &&
          verifiedRate.current &&
          canAdvance &&
          handsFree &&
          accurate(r, plan.step)
        ) {
          rate("audio", r);
          return;
        }
        stage("rate");
        return;
      }
      animation.current = requestAnimationFrame(tick);
    }
    tick();
  }
  useEffect(() => {
    if (phase !== "break") return;
    const id = setInterval(() => {
      const left = until.current - performance.now();
      if (left <= 0) {
        clearInterval(id);
        begin(false);
      } else time(Math.ceil(left / 1000));
    }, 100);
    return () => clearInterval(id);
  }, [phase]);
  const positions =
    events[index]?.event.notes.map((n) => n.s + "-" + n.f) ?? [];
  return (
    <div className="trainer">
      <div className="between">
        <Back
          go={back}
          title={study.id.startsWith("clip-") ? "Repertoire" : "Technique"}
        />
        <small>
          {families[study.group]} · Level {study.level}
        </small>
      </div>
      <h1>{study.title}</h1>
      <p>{study.skill}</p>
      {study.source?.tuning && (
        <p>
          Low to high ·{" "}
          {study.source.tuning.map((m) => note(m, true)).join(" ")} · Capo{" "}
          {study.source.capo} · Frets relative to capo. Tempo follows the score
          in proportion to your starting BPM. Articulations are visual cues.
        </p>
      )}
      <details>
        <summary>Execution & musical application</summary>
        {Object.entries({
          Prerequisite: study.requires,
          Mechanics: study.why,
          "Watch for": study.mistake,
          "Clean take": study.clean,
          Easier: study.easy,
          Harder: study.hard,
          Application: study.apply,
        }).map(([label, v]) => (
          <p key={label}>
            <b>{label}</b> {v}
          </p>
        ))}
      </details>
      {!study.id.startsWith("clip-") && (
        <>
          <Hands
            events={events.slice(0, events.length / cycles)}
            index={index}
            left={s.left}
          />
          <div className="row">
            <button disabled={locked} onClick={() => preset("light")}>
              Slow first bar
            </button>
            <button disabled={locked} onClick={() => preset("score")}>
              Written pace
            </button>
            <button disabled={locked} onClick={() => preset("long")}>
              Four-cycle challenge
            </button>
          </div>
        </>
      )}
      {minutes && (
        <div className="between">
          <b>
            Routine · {(played / 60000).toFixed(1)} / {minutes} min played
          </b>
          <button onClick={next}>Next stage →</button>
        </div>
      )}
      <div className="panel deck">
        <div className="between">
          {[
            [bpm, "BPM"],
            [target, "Target"],
            [nps.toFixed(2), "Notes/s"],
            [best(mine) || "—", "Best BPM"],
            [sessionTakes.length, "Takes"],
          ].map(([value, label]) => (
            <div key={label}>
              <h2>{value}</h2>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <div className="between">
          <b>
            {study.source
              ? "M" +
                (study.source.numbers?.[playingBar] ?? origin + playingBar) +
                " · " +
                study.source.meters[playingBar].join("/") +
                " · 1/" +
                study.source.pulse +
                " click"
              : countLabel +
                "/" +
                study.meter[1] +
                " · " +
                division +
                " per click"}
          </b>
          <span role="status">
            {phase === "break"
              ? "Rest · " + seconds + "s"
              : cue || state.wins + " / " + needed + " steady"}
          </span>
        </div>
        {!!study.source?.warnings.length && (
          <details>
            <summary>
              Score adjustments · {study.source.warnings.length} measures
            </summary>
            {study.source.warnings.some((w) =>
              /grace notes? omitted/.test(w),
            ) && (
              <p>
                This older practice copy was saved without grace notes. Open the
                full score or reimport the original and save a new passage to
                include them.
              </p>
            )}
            {study.source.warnings.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </details>
        )}
        {events.some((e) => e.grace) && (
          <small>
            Small frets are grace notes. ↗ leads into the beat. ↓ starts on it.
            Check their articulation yourself.
          </small>
        )}
        <small>
          Full clean {peaks.peak || "—"} · 30s sustained{" "}
          {peaks.sustained || "—"} · burst {peaks.burst || "—"} · audio matched{" "}
          {peaks.audio || "—"} BPM
        </small>
        <Tab
          key={first + "-" + last}
          tuning={study.source?.tuning}
          numbers={study.source?.numbers}
          origin={origin}
          events={events.slice(0, events.length / cycles)}
          index={index}
          division={division}
        />
        {show && <Board t={t} hi={s.frets} selected={positions} only />}
        <div className="controls row">
          {phase === "idle" ? (
            <>
              <button
                className="primary"
                disabled={wrong}
                onClick={() => begin(false)}
              >
                Practice
              </button>
              <button onClick={() => begin(true)}>Listen</button>
            </>
          ) : (
            <button onClick={stop}>
              {phase === "rate" ? "Discard" : "Stop"}
            </button>
          )}
          {phase === "rate" && (
            <>
              <button className="primary" onClick={() => rate("clean")}>
                Clean & relaxed
              </button>
              <button onClick={() => rate("uneven")}>Uneven</button>
              <button onClick={() => rate("tense")}>Tense · rest</button>
              {mic && (
                <button onClick={() => rate("uncertain")}>Uncertain</button>
              )}
            </>
          )}
        </div>
        {wrong && (
          <p>
            Use standard tuning and enough frets for this study. Listening
            remains available.
          </p>
        )}
        {phase === "rate" && (
          <p>{study.clean} Rate both hands yourself. Stop if anything hurts.</p>
        )}
        {result && (
          <div className="report">
            <b>
              {result.uncertain
                ? "Uncertain signal"
                : result.correct +
                  " / " +
                  result.expected +
                  (result.timingOnly ? " timed attacks" : " exact attacks")}
            </b>
            <p>
              {result.missed} missed · {result.wrong} incorrect · {result.extra}{" "}
              extra{" "}
              {result.chords > 0 &&
                " · " + result.chordsRight + "/" + result.chords + " chords"}
            </p>
            {!!result.graceTotal && (
              <p>
                Grace attacks heard · {result.graceHeard} / {result.graceTotal}.
                Check ornaments by ear. Missed grace notes do not count as
                missed main attacks.
              </p>
            )}
            {!result.uncertain && (
              <>
                <p>
                  {Math.abs(result.bias)} ms{" "}
                  {result.bias < 0 ? "early" : "late"} ·{" "}
                  {Math.round((Math.abs(result.bias) / plan.step) * 100)}% of a
                  slot · {result.jitter} ms spread · {result.drift} ms drift
                </p>
                <small>
                  Offsets in ms ·{" "}
                  {result.offsets
                    .map((x) => (x === null ? "–" : x > 0 ? "+" + x : x))
                    .join(" / ")}
                </small>
              </>
            )}
          </div>
        )}
      </div>
      {study.id.startsWith("clip-") && (
        <p>
          Passage history ·{" "}
          {mine.filter((x) => x.full && x.grade === "clean").length} full clean
          takes · {(mine.reduce((sum, x) => sum + x.ms, 0) / 60000).toFixed(1)}{" "}
          min at this subdivision
        </p>
      )}
      <fieldset disabled={locked}>
        <div className="fields">
          <Select
            name="Speed plan"
            values={modes}
            value={mode}
            set={(x) => {
              choose(x);
              set({ ...state, wins: 0, errors: 0, round: 0 });
            }}
          />
          <Range
            name="Working BPM"
            min={30}
            max={240}
            value={state.bpm}
            set={(bpm) => {
              goal(Math.max(target, bpm));
              set({ bpm, errors: 0, wins: 0, round: 0 });
            }}
          />
          <Range
            name="Target BPM"
            min={state.bpm}
            max={240}
            value={target}
            set={goal}
          />
          {!study.source && (
            <Select
              name="Notes per click"
              values={study.divisions}
              value={division}
              set={divide}
            />
          )}
          <Select
            name="From measure"
            labels={study.source?.numbers?.map(
              (n, i) => String(i + 1) + " · M" + n,
            )}
            values={study.bars.map((_, i) => i + origin)}
            value={first + origin}
            set={(v) => {
              trimHead(0);
              trimTail(study.bars[Math.max(last, v - origin)].length - 1);
              from(v - origin);
              to(Math.max(last, v - origin));
            }}
          />
          <Select
            name="Through measure"
            labels={study.source?.numbers
              ?.slice(first)
              .map((n, i) => String(i + first + 1) + " · M" + n)}
            values={study.bars.map((_, i) => i + origin).slice(first)}
            value={last + origin}
            set={(v) => {
              trimTail(study.bars[v - origin].length - 1);
              to(v - origin);
            }}
          />
          <Select
            name="Start event in first measure"
            value={startNote + 1}
            values={study.bars[first].map((_, i) => i + 1)}
            set={(v) => {
              trimHead(v - 1);
              if (first === last) trimTail(Math.max(endNote, v - 1));
            }}
          />
          <Select
            name="Last event in final measure"
            value={endNote + 1}
            values={study.bars[last]
              .map((_, i) => i + 1)
              .slice(first === last ? startNote : 0)}
            set={(v) => trimTail(v - 1)}
          />
          {study.shifts.length > 1 && (
            <Select
              name="Shift up by frets"
              values={study.shifts}
              value={shift}
              set={move}
            />
          )}
          <Range name="Step BPM" min={1} max={12} value={increment} set={inc} />
          <Range
            name="Clean takes to advance"
            min={1}
            max={8}
            value={needed}
            set={requireWins}
          />
          {mode !== "Endurance" && !burst && (
            <Select
              name="Cycles per take"
              values={[1, 2, 4, 8]}
              value={repeats}
              set={repeatCount}
            />
          )}
          <Select
            name="Count-in clicks"
            value={count}
            values={[0, 2, 4, 8]}
            set={countIn}
          />
          <Range
            name="Rest seconds"
            min={0}
            max={30}
            value={rest}
            set={pause}
          />
        </div>
        <div className="row">
          {(
            [
              ["Loop", loop, repeat],
              ["Click", click, met],
              ["Accent", accent, strong],
              ["Fretboard", show, neck],
              ["Microphone", mic, listen],
            ] as const
          )
            .filter(([v]) => v !== "Fretboard" || !study.source?.tuning)
            .map(([v, on, toggle]) => (
              <button key={v} aria-pressed={on} onClick={() => toggle(!on)}>
                {v}
              </button>
            ))}
        </div>
        {mic && (
          <button aria-pressed={timing} onClick={() => tapOnly(!timing)}>
            Timing only
          </button>
        )}
        {mic && eligible && (
          <>
            <Range
              name="Latency correction (ms)"
              min={0}
              max={500}
              step={5}
              value={latency}
              set={offset}
            />
            {canAdvance && verifiedRate.current && (
              <button aria-pressed={handsFree} onClick={() => auto(!handsFree)}>
                Hands-free audio progression
              </button>
            )}
          </>
        )}
      </fieldset>
      <p>
        {
          {
            Ladder:
              "Advance after the selected number of steady takes. Two uneven ratings reduce tempo.",
            Manual: "Set tempo yourself between takes.",
            Burst:
              "Play the opening two clicks, then rest for at least three seconds.",
            Contrast: "Alternate 70% speed with full working tempo.",
            Endurance: "Start with two cycles and build to eight per take.",
          }[mode]
        }{" "}
        Only full, self-rated clean takes set records.
      </p>
      {mic && (
        <p>
          {!eligible
            ? "Use manual ratings at this speed or for this articulation."
            : error ||
              (!frame
                ? "Waiting for microphone…"
                : (timing
                    ? "Transient timing · rate manually"
                    : poly
                      ? "Chord · rate manually"
                      : canAdvance
                        ? "Separated notes"
                        : "Pitch feedback · rate manually") +
                  " input · " +
                  frame.tones.length +
                  " pitches. Use headphones. Match the click on a slow drill and adjust correction by the reported offset. Audio checks pitches and timing only.")}
        </p>
      )}
    </div>
  );
}
