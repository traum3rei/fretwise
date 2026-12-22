import { useState } from "react";
import { ChevronRight, Check } from "lucide-react";
import { add } from "../store";
import { useProfile, Select, Back } from "../common";
import { families, lessons } from "./library";
import {
  routine,
  takes,
  complete,
  best,
  week,
  records as peaks,
  stages,
  type Collection,
} from "./training";
import { Trainer } from "./Trainer";
import "./technique.css";
const tabs = ["Courses", "Routines", "History"];
export default function Technique({
  initial = -1,
  songs,
  importScore,
  theory,
  ear,
}: {
  initial?: number;
  importScore: (i: number) => void;
  songs: (i: number) => void;
  theory: (i: number) => void;
  ear: (i: number) => void;
}) {
  const { rows } = useProfile(),
    history = takes(rows).filter((x) => !x.id.startsWith("clip-"));
  const [tab, view] = useState(0),
    [family, open] = useState(initial),
    [id, pick] = useState(""),
    [plan, setPlan] = useState<Collection>(),
    [index, at] = useState(0);
  const [query, search] = useState("");
  const study = lessons.find((x) => x.id === id);
  function start(id: string) {
    pick(id);
    window.scrollTo(0, 0);
  }
  if (study)
    return (
      <Trainer
        key={id + index}
        study={study}
        back={() => {
          pick("");
          setPlan(undefined);
        }}
        minutes={
          plan
            ? Math.floor(plan.minutes / plan.ids.length) +
              (index < plan.minutes % plan.ids.length ? 1 : 0)
            : undefined
        }
        next={() => {
          if (!plan) return;
          const next = plan.ids[index + 1];
          at(index + 1);
          start(next || "");
          if (!next) setPlan(undefined);
        }}
      />
    );
  return (
    <div className="studio">
      <div className="between title">
        <h1>Technique</h1>
        <div className="row">
          <button className="primary" onClick={() => importScore(family)}>
            Import Guitar Pro / MusicXML
          </button>
          <button
            onClick={() =>
              theory([0, 2, 1, 3, 5, 6, 6, 0, 1, 7, 8, 10][family])
            }
          >
            Related theory
          </button>
          <button onClick={() => songs(family)}>Repertoire</button>
          {tabs.map((x, i) => (
            <button
              key={x}
              aria-pressed={tab === i}
              onClick={() => {
                view(i);
                open(-1);
              }}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      {tab === 0 && family < 0 && (
        <>
          <p>
            Build control before speed. Choose a study, listen to the rhythm and
            start with relaxed, even attacks.
          </p>
          <div className="grid">
            {families.map((name, i) => {
              const items = lessons.filter((s) => s.group === i),
                count = items.filter((s) => complete(history, s.id)).length;
              return (
                <button
                  className="course"
                  key={name}
                  onClick={() => {
                    search("");
                    open(i);
                  }}
                >
                  <div className="between">
                    <span className="eyebrow">
                      Series {String(i + 1).padStart(2, "0")}
                    </span>
                    <ChevronRight size={17} />
                  </div>
                  <h3>{name}</h3>
                  <small>
                    {items
                      .slice(0, 3)
                      .map((s) => s.title)
                      .join(" · ")}
                  </small>
                  <div className="row">
                    <progress value={count} max={items.length} />
                    <small>
                      {count} / {items.length}
                    </small>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
      {tab === 0 && family >= 0 && (
        <>
          <Back go={() => open(-1)} title="All techniques" />
          <h2>{families[family]}</h2>
          <div className="row">
            <button
              onClick={() =>
                ear([0, 2, 13, 6, 12, 9, 13, 14, 1, 14, 1, 15][family])
              }
            >
              Train by ear
            </button>
            <button className="primary" onClick={() => importScore(family)}>
              Import Guitar Pro / MusicXML
            </button>
            <button
              onClick={() =>
                theory([0, 2, 1, 3, 5, 6, 6, 0, 1, 7, 8, 10][family])
              }
            >
              Related theory
            </button>
            <button onClick={() => songs(family)}>Optional songs</button>
          </div>
          <p>
            Complete each study with three full, clean self-assessments. Use the
            tab and click at any speed. Take breaks between sets.
          </p>
          <label>
            Find a study
            <input
              type="search"
              placeholder="Skill, title or level"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {lessons
            .filter(
              (x) =>
                x.group === family &&
                [x.title, x.skill, x.apply, "Level " + x.level]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()),
            )
            .map((s, i) => (
              <button key={s.id} className="strip" onClick={() => start(s.id)}>
                <b>{complete(history, s.id) ? <Check /> : i + 1}</b>
                <div>
                  {s.title}
                  <small>{s.skill}</small>
                  <small>
                    Level {s.level} · {s.bpm} BPM · {s.meter.join("/")} ·{" "}
                    {s.sub} slots per click · {s.tuning}
                  </small>
                </div>
                <ChevronRight />
              </button>
            ))}
        </>
      )}
      {tab === 1 && (
        <Routines
          run={(r) => {
            setPlan(r);
            at(0);
            start(r.ids[0]);
          }}
        />
      )}
      {tab === 2 && <History play={start} />}
    </div>
  );
}
function Routines({ run }: { run: (r: Collection) => void }) {
  const { rows } = useProfile(),
    history = takes(rows).filter((x) => !x.id.startsWith("clip-"));
  const [minutes, length] = useState(30),
    [level, difficulty] = useState(3),
    [focus, specialize] = useState(2),
    [goal, aim] = useState<"Control" | "Speed" | "Musicality">("Control"),
    [custom, edit] = useState<string[]>(),
    [name, title] = useState("");
  const ids = custom ?? routine(lessons, history, level, focus, goal);
  const plan = { name: name.trim(), minutes, ids };
  const saved = rows.flatMap((x) =>
    x.data.type === "routine" ? [x.data.value] : [],
  );
  return (
    <div className="panel">
      <h2>Plan a session</h2>
      <div className="fields">
        <Select
          name="Minutes"
          values={[15, 30, 60, 90]}
          value={minutes}
          set={length}
        />
        <Select
          name="Focus"
          values={families}
          value={families[focus]}
          set={(v) => {
            edit(undefined);
            specialize(families.indexOf(v));
          }}
        />
        <Select
          name="Difficulty"
          values={[1, 2, 3, 4, 5]}
          value={level}
          set={(v) => {
            edit(undefined);
            difficulty(v);
          }}
        />
        <Select
          name="Goal"
          values={["Control", "Speed", "Musicality"] as const}
          value={goal}
          set={(v) => {
            edit(undefined);
            aim(v);
          }}
        />
      </div>
      <p>
        Time counts active playing. Take extra rest between blocks. The focus
        stage introduces your preferred skill even if its first study is above
        your level.
      </p>
      {ids.map((x, i) => (
        <div className="between stage" key={i}>
          <Select
            name={
              stages[i] +
              " · " +
              (Math.floor(minutes / ids.length) +
                (i < minutes % ids.length ? 1 : 0)) +
              " min"
            }
            values={lessons.map((l) => l.id)}
            labels={lessons.map((l) => l.title)}
            value={x}
            set={(v) => edit(ids.map((a, j) => (j === i ? v : a)))}
          />
          <small>{families[lessons.find((s) => s.id === x)!.group]}</small>
        </div>
      ))}
      <div className="row">
        <button className="primary" onClick={() => run(plan)}>
          Start routine
        </button>
        <button onClick={() => edit(undefined)}>Regenerate</button>
      </div>
      <div className="row">
        <input
          aria-label="Collection name"
          placeholder="Collection name"
          maxLength={70}
          value={name}
          onChange={(e) => title(e.target.value)}
        />
        <button
          disabled={!plan.name}
          onClick={() => {
            add({ type: "routine", value: plan });
            title("");
          }}
        >
          Save collection
        </button>
      </div>
      {saved.map((r, i) => (
        <button
          key={i}
          className="strip"
          onClick={() => {
            length(r.minutes);
            edit(r.ids);
            title(r.name);
          }}
        >
          {r.name} · {r.minutes} min
        </button>
      ))}
    </div>
  );
}
function History({ play }: { play: (id: string) => void }) {
  const history = takes(useProfile().rows).filter(
    (x) => !x.id.startsWith("clip-"),
  );
  const [group, filter] = useState(-1),
    [division, divide] = useState(0);
  const a = history.filter(
    (x) =>
      (group < 0 || x.group === group) &&
      (!division || x.division === division),
  );
  const measured = a.filter(
    (x) => x.result && !x.result.uncertain && !x.result.timingOnly,
  );
  const sum = (field: "correct" | "expected") =>
    measured.reduce((n, x) => n + x.result![field], 0);
  const records = Array.from(new Set(a.map((x) => x.id + "-" + x.division)));
  return (
    <div className="panel">
      <h2>Practice history</h2>
      <div className="fields">
        <Select
          name="Technique"
          values={["All", ...families]}
          value={families[group] ?? "All"}
          set={(v) => filter(families.indexOf(v))}
        />
        <Select
          name="Slots per click"
          value={division}
          values={[0, 1, 2, 3, 4, 6]}
          labels={["All", "1", "2", "3", "4", "6"]}
          set={divide}
        />
      </div>
      <div className="between">
        {[
          [a.length, "Takes"],
          [a.filter((x) => x.grade === "clean").length, "Clean"],
          [(a.reduce((n, x) => n + x.ms, 0) / 60000).toFixed(1), "Minutes"],
          [division ? best(a) || "—" : "Filter grid", "Best BPM"],
          [
            sum("expected")
              ? Math.round((sum("correct") / sum("expected")) * 100) + "%"
              : "—",
            "Pitch matches",
          ],
          [
            measured.length + " / " + a.filter((x) => x.result).length,
            "Usable mic takes",
          ],
        ].map(([n, k]) => (
          <div key={k}>
            <h3>{n}</h3>
            <small>{k}</small>
          </div>
        ))}
      </div>
      <details open>
        <summary>Last seven days by technique</summary>
        {families.map((name, i) => {
          const r = week(a.filter((x) => x.group === i));
          const [id, first, last, start, end] = r.trouble?.[0].split("/") ?? [];
          if (!r.days && !r.prior) return null;
          return (
            <p key={name}>
              <b>{name}</b> · {r.days} days · {r.minutes.toFixed(1)} min
              (previous {r.prior.toFixed(1)}) · {r.clean} self-rated clean ·{" "}
              {r.audio} audio matches{" "}
              {r.spread !== null && " · " + r.spread + " ms mean timing spread"}
              {r.trouble && (
                <small>
                  Revisit {lessons.find((x) => x.id === id)?.title} · M
                  {+first + 1} event {+start + 1} to M{+last + 1}{" "}
                  {+end >= 0 ? "event " + (+end + 1) : "end"} · {r.trouble[1]}{" "}
                  difficult takes
                </small>
              )}
            </p>
          );
        })}
      </details>
      {!a.length && <p>No rated takes in this selection.</p>}
      {records.map((key) => {
        const list = a.filter((x) => x.id + "-" + x.division === key),
          last = list.at(-1)!,
          peak = Math.max(...list.map((x) => x.bpm));
        return (
          <button className="strip" key={key} onClick={() => play(last.id)}>
            <div>
              {lessons.find((x) => x.id === last.id)?.title} · {last.division}{" "}
              per click
              <small>
                30s sustainable {peaks(list).sustained || "—"} · Burst{" "}
                {peaks(list).burst || "—"} · Audio matched{" "}
                {peaks(list).audio || "—"} · Best full take {best(list) || "—"}{" "}
                BPM · Latest {last.nps.toFixed(2)} notes/s
              </small>
              <div className="trend" aria-label="Tempo by take, oldest first">
                {list.slice(-32).map((x, i) => (
                  <span
                    key={i}
                    title={
                      new Date(x.at).toLocaleString() +
                      " · " +
                      x.bpm +
                      " BPM · " +
                      x.grade
                    }
                    style={{
                      height: Math.round((42 * x.bpm) / peak),
                      background:
                        x.grade === "clean" ? "var(--lime)" : "var(--dim)",
                    }}
                  />
                ))}
              </div>
            </div>
            <ChevronRight />
          </button>
        );
      })}
      <small>
        Tempo over the last 32 takes per study. Green marks self-rated clean
        execution.
      </small>
      {a
        .slice(-15)
        .reverse()
        .map((x) => (
          <p key={x.at}>
            {new Date(x.at).toLocaleString()} · {x.id} · {x.bpm} BPM · {x.grade}
            {x.result &&
              !x.result.uncertain &&
              " · " +
                x.result.correct +
                "/" +
                x.result.expected +
                " · " +
                x.result.jitter +
                " ms spread"}
          </p>
        ))}
    </div>
  );
}
