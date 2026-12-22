import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  AudioLines,
  RotateCcw,
  Compass,
  ChartNoAxesColumn,
  Settings2,
  ChevronRight,
  ArrowRight,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ChevronDown,
  Check,
  UserRound,
  Layers3,
  Ear as EarIcon,
  Guitar as GuitarIcon,
} from "lucide-react";
import { courses, type Block } from "./curriculum";
import { Art, Guitar, colors } from "./art";
import { Player, type Run } from "./player";
import { Board } from "./board";
import { useProfile, Back, Listen } from "./common";
import { defaults } from "./exercises";
import { completed, history, review } from "./progress";
import { board, note } from "./theory";
import { play } from "./audio";
import "./style.css";
const Tools = lazy(() => import("./tools"));
const Ear = lazy(() => import("./ear/Ear"));
const Repertoire = lazy(() => import("./repertoire/Repertoire"));
const Technique = lazy(() => import("./technique/Technique"));
const nav = [
  "Learn",
  "Practice",
  "Review",
  "Explore",
  "Progress",
  "Technique",
  "Ear",
];
const icons = [
  BookOpen,
  AudioLines,
  RotateCcw,
  Compass,
  ChartNoAxesColumn,
  GuitarIcon,
  EarIcon,
];
const num = (i: number) => String(i + 1).padStart(2, "0");
function App() {
  const { s, t, rows, user, status, callback } = useProfile(),
    past = history(rows),
    done = (id: string) => completed(past, id);
  const [link, focus] = useState(-1);
  const [page, set] = useState(0),
    [ci, course] = useState(-1),
    [li, lesson] = useState(-1),
    [list, toggle] = useState(false),
    [run, start] = useState<Run>(),
    [filter, filterSet] = useState("All courses");
  const next = Math.max(
    0,
    courses.findIndex((c) => c.lessons.some((l) => !done(l.id))),
  );
  const index = ci < 0 ? next : ci,
    c = courses[index],
    nextLesson = Math.max(
      0,
      c.lessons.findIndex((l) => !done(l.id)),
    ),
    l = c.lessons[li < 0 ? nextLesson : li];
  const count = (i: number) =>
    courses[i].lessons.filter((x) => done(x.id)).length;
  const due = review(past).filter((v) => v.due <= Date.now()).length;
  function go(i: number, subject = -1) {
    focus(subject);
    set(i);
    course(-1);
    lesson(-1);
    start(undefined);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ci, li, page, run]);
  useEffect(() => {
    document.documentElement.classList.toggle("light", s.light);
  }, [s.light]);
  useEffect(() => {
    start(undefined);
  }, [user]);
  useEffect(() => {
    if (callback) go(5);
  }, [callback]);
  const [sound, setSound] = useState<number[]>([]);
  const [checkpoint,setCheckpoint]=useState(false);
  const [auto, autoSet] = useState(
    () => localStorage.getItem("fw-handsfree") === "1",
  );
  const [step, setStep] = useState(0),
    [key, setKey] = useState(0),
    [shown, setShown] = useState(false);
  useEffect(() => {
    setStep(0);
    setKey(0);
    setShown(false);
  }, [ci, li]);
  const positions = board(t, 0, s.frets);
  const mapped = (a: number[]) => {
    const used = new Set<number>();
    return [...a]
      .sort((a, b) => a - b)
      .map((m) => {
        const choices = positions
          .filter((p) => p.m === m)
          .sort((a, b) => a.f - b.f);
        const x = choices.find((p) => !used.has(p.s)) ?? choices[0];
        if (x) used.add(x.s);
        return x?.id;
      })
      .filter(Boolean);
  };
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => go(0)}>
            <AudioLines size={32} strokeWidth={2.8} />
            Fretwise
          </button>
          <nav>
            {[0, 5, 6, 1, 2, 3, 4].map((i) => {
              const v = nav[i];
              const Icon = icons[i];
              return (
                <button
                  key={v}
                  onClick={() => go(i >= 5 ? i + 1 : i)}
                  aria-current={
                    page === (i >= 5 ? i + 1 : i) ? "page" : undefined
                  }
                >
                  <Icon size={18} />
                  {v}
                  {i === 2 && !!due && <sup>{due}</sup>}
                </button>
              );
            })}
          </nav>
          <div className="row">
            <button
              className="bare gear"
              aria-label="Settings"
              onClick={() => go(5)}
            >
              <Settings2 size={21} />
            </button>
            <button
              aria-label="Account"
              onClick={() => go(5)}
              className="avatar"
            >
              <UserRound size={19} />
            </button>
          </div>
        </div>
      </header>
      <main>
        {status.startsWith("Sync failed") && <p role="status">{status}</p>}
        {run ? (
          <Player
            run={run}
            back={() => start(undefined)}
            finish={() => {
              start(undefined);
              if (page === 0) lesson(-1);
              else go(4);
            }}
          />
        ) : page !== 0 ? (
          <Suspense fallback={<p>Loading…</p>}>
            {page === 8 || page === 9 ? (
              <Repertoire
                startImport={page === 9}
                key={user}
                initial={link}
                practice={(i) => go(6, i)}
              />
            ) : page === 7 ? (
              <Ear key={user} initial={link} />
            ) : page === 6 ? (
              <Technique
                theory={(i) => {
                  go(0);
                  course(i);
                }}
                key={user}
                initial={link}
                songs={(i) => go(8, i)}
                importScore={(i) => go(9, i)}
                ear={(i) => go(7, i)}
              />
            ) : (
              <Tools page={page} start={start} go={go} />
            )}
          </Suspense>
        ) : ci < 0 ? (
          <>
            <div className="between title">
              <h1>Learning path</h1>
              <button className="tune" onClick={() => go(5)}>
                <SlidersHorizontal size={16} />
                {s.tuning} {s.tuning === "Standard" ? "tuning" : ""}
                <ChevronDown size={15} />
              </button>
            </div>
            <section className="hero">
              <Guitar />
              <div className="copy">
                <div className="eyebrow">
                  <span className="dash" />
                  {count(index) ? "Continue learning" : "Start here"}{" "}
                  <span> / </span> Course {num(index)}
                </div>
                <h2>{c.title}</h2>
                <p>{c.intro}</p>
                <button
                  className="primary"
                  onClick={() => {
                    course(index);
                    lesson(nextLesson);
                    setSound([]);
                  }}
                >
                  {count(index) ? "Continue lesson" : "Start lesson"}
                  <ArrowRight size={19} />
                </button>
                <div className="meta">
                  Lesson {nextLesson + 1} of {c.lessons.length} <span>·</span>{" "}
                  {l.title}
                </div>
              </div>
            </section>
            <div className="between library">
              <h2>
                Courses <small>{courses.length}</small>
              </h2>
              <div className="row">
                <select
                  aria-label="Filter courses"
                  value={filter}
                  onChange={(e) => filterSet(e.target.value)}
                >
                  {[
                    "All courses",
                    "Not started",
                    "In progress",
                    "Completed",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <div className="switch">
                  <button
                    aria-label="Grid"
                    aria-pressed={!list}
                    onClick={() => toggle(false)}
                  >
                    <LayoutGrid size={17} />
                  </button>
                  <button
                    aria-label="List"
                    aria-pressed={list}
                    onClick={() => toggle(true)}
                  >
                    <List size={19} />
                  </button>
                </div>
              </div>
            </div>
            <div className={list ? "stack" : "grid"}>
              {courses.map((x, i) => {
                const n = count(i),
                  max = x.lessons.length,
                  status =
                    n === max ? "Completed" : n ? "In progress" : "Not started";
                return filter === "All courses" || filter === status ? (
                  <button
                    className="course"
                    key={x.title}
                    onClick={() => course(i)}
                  >
                    <Art i={i} />
                    <div className="eyebrow" style={{ color: colors[i % 6] }}>
                      Course {num(i)}
                    </div>
                    <h3>{x.title}</h3>
                    <div className="meta">
                      <Layers3 size={15} />
                      {max} lessons
                    </div>
                    <div className="row">
                      <progress value={n} max={max} />
                      <small>{Math.round((n / max) * 100)}%</small>
                    </div>
                  </button>
                ) : null;
              })}
            </div>
            {filter !== "All courses" &&
              !document.hidden &&
              courses.every(
                (x, i) =>
                  (count(i) === x.lessons.length
                    ? "Completed"
                    : count(i)
                      ? "In progress"
                      : "Not started") !== filter,
              ) && <p>No courses match this filter.</p>}
          </>
        ) : li < 0 ? (
          <>
            <Back go={() => course(-1)} title="Learning path" />
            <h1>{c.title}</h1>
            <p>{c.intro}</p>
            {c.lessons.map((a, i) => (
              <button
                className="strip"
                key={a.id}
                onClick={() => {
                  lesson(i);
                  setSound([]);
                }}
              >
                <b>{done(a.id) ? <Check /> : num(i)}</b>
                <div>
                  {a.title}
                  <small>{a.goal}</small>
                </div>
                <ChevronRight />
              </button>
            ))}
          </>
        ) : (
          <>
            <Back go={() => lesson(-1)} title={c.title} />
            <div className="lesson-progress">
              <span>
                LESSON {num(li)} · {l.blocks.length} STEPS
              </span>
              <progress max={l.blocks.length} value={step + 1} />
            </div>
            <h1>{l.title}</h1>
            <section className="lesson-step panel" aria-live="polite">
              <small>
                STEP {step + 1} OF {l.blocks.length}
              </small>
              <h2>{l.blocks[step].title}</h2><button className="bare" onClick={()=>start({lesson:l.id,kind:l.kind,c:{...defaults,...l.config,hi:Math.min(s.frets,l.config?.hi??12)}})}>Start exercise</button>
              {l.blocks[step].type === "explain" && (
                <>
                  <p>{l.blocks[step].text}</p>
                  <p>
                    <b>Why it matters</b> · {l.blocks[step].why}
                  </p>
                </>
              )}
              {l.blocks[step].type === "diagram" && (
                <>
                  <p>
                    Change the key and compare the notes. Play a note to hear
                    its register and see where it sits on your neck.
                  </p>
                  <div className="row">
                    <label>
                      Key
                      <select
                        value={key}
                        onChange={(e) => setKey(+e.target.value)}
                      >
                        {Array.from({ length: 12 }, (_, i) => (
                          <option value={i} key={i}>
                            {note(48 + i)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button onClick={() => setSound([])}>Show all</button>
                  </div>
                  <Board
                    t={t}
                    hi={s.frets}
                    selected={
                      sound.length
                        ? mapped(sound)
                        : l.blocks[step].notes
                            .flatMap((row) =>
                              row.map(
                                (n) =>
                                  ((n + key) % 12) + Math.floor(n / 12) * 12,
                              ),
                            )
                            .flatMap((row)=>row).map((n)=>mapped([n])[0]).filter(Boolean)
                    }
                    only
                  />
                  <div className="row">
                    {l.blocks[step].notes.slice(0, 8).map((row, i) => {
                      const a = row.map(
                        (n) => ((n + key) % 12) + Math.floor(n / 12) * 12,
                      );
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            play([a]);
                            setSound(a);
                          }}
                        >
                          {a.map((n) => note(n, true)).join(" · ")}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              {l.blocks[step].type === "listen" && (
                <>
                  <p>{l.blocks[step].prompt}</p>
                  <div className="row">
                    {l.blocks[step].notes.slice(0, 8).map((row, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setSound(row);
                          play([row]);
                        }}
                      >
                        Listen {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setSound([]);
                        play((l.blocks[step] as Extract<Block,{type:"listen"}>).notes);
                      }}
                    >
                      Play phrase
                    </button>
                  </div>
                  <Board
                    t={t}
                    hi={s.frets}
                    selected={sound.length ? mapped(sound) : []}
                    only
                  />
                </>
              )}
              {(l.blocks[step].type === "guided" ||
                l.blocks[step].type === "apply" || checkpoint) && (
                <>
                  <p>{(l.blocks[step] as Extract<Block,{type:"guided"|"apply"}>).prompt}</p>
                  <Listen seq={l.example} highlight={setSound} />
                  <Board
                    t={t}
                    hi={s.frets}
                    selected={
                      sound.length ? mapped(sound) : l.example.flatMap((row)=>row).map((n)=>mapped([n])[0]).filter(Boolean)
                    }
                    only
                  />
                  <button onClick={()=>start({lesson:l.id,kind:l.kind,c:{...defaults,...l.config,hi:Math.min(s.frets,l.config?.hi??12)}})}>Start exercise</button>
                  <button
                    className="primary"
                    onClick={() =>
                      start({
                        lesson: l.id,
                        kind: l.kind,
                        c: {
                          ...defaults,
                          ...l.config,
                          root: key,
                          hi: Math.min(s.frets, l.config?.hi ?? 12),
                        },
                      })
                    }
                  >
                    Practice on guitar
                  </button>
                </>
              )}
              {l.blocks[step].type === "exercise" && (
                <>
                  <p>
                    {l.blocks[step].prompt ?? "Find the answer on your guitar."}
                  </p>
                  <button
                    className="primary"
                    onClick={() =>
                      start({
                        lesson: l.id,
                        kind: (l.blocks[step] as Extract<Block,{type:"exercise"}>).kind,
                        c: {
                          ...defaults,
                          ...l.config,
                          ...(l.blocks[step] as Extract<Block,{type:"exercise"}>).config,
                          hi: Math.min(s.frets, l.config?.hi ?? 12),
                        },
                      })
                    }
                  >
                    Start this checkpoint
                  </button>
                  <button
                    aria-pressed={auto}
                    onClick={() => {
                      autoSet(!auto);
                      localStorage.setItem("fw-handsfree", auto ? "0" : "1");
                    }}
                  >
                    Hands-free progression {auto ? "on" : "off"}
                  </button>
                </>
              )}
              {l.blocks[step].type === "checkpoint" && (
                <>
                  <p>{l.blocks[step].prompt}</p>
                  <button onClick={() => setShown(true)}>Reveal</button>
                  {shown && <p>{l.blocks[step].answer}</p>}
                </>
              )}
              <div className="between lesson-nav">
                <button
                  disabled={!step}
                  onClick={() => {
                    setStep(step - 1);
                    setSound([]);
                  }}
                >
                  Previous
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setSound([]);
                    setShown(false);
                    if (step + 1 < l.blocks.length) setStep(step + 1);
                    else if (li + 1 < c.lessons.length) {
                      lesson(li + 1);
                      setStep(0);
                    } else lesson(-1);
                  }}
                >
                  {step + 1 === l.blocks.length ? "Finish lesson" : "Continue"}
                </button>
              </div>
            </section>
            <div className="row">
              <button
                onClick={() =>
                  go(7, [0, 2, 3, 6, 9, 7, 13, 10, 5, 8, 12, 15][ci])
                }
              >
                Train this by ear
              </button>
              <button
                onClick={() =>
                  go(6, [0, 1, 2, 5, 3, 4, 5, 3, 2, 11, 4, 11][ci])
                }
              >
                Related technique
              </button>
            </div>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (
  location.protocol !== "file:" &&
  import.meta.env.PROD &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("/sw.js");
