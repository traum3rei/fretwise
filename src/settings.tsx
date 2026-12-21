import { deleteScores, clearCache } from "./repertoire/files";
import { PasswordAuth } from "./password-auth";
import { useEffect, useState } from "react";
import { add, client, sync } from "./store";
import { type Settings } from "./progress";
import { line, label } from "./exercises";
import { note, tunings, midi } from "./theory";
import { play, useMic } from "./audio";
import { Select, Listen, Range, useProfile } from "./common";
export function Clock({ song }: { song?: number[][] }) {
  const { s } = useProfile(),
    [running, run] = useState(false);
  useEffect(() => {
    if (!running) return;
    let n = 0;
    const beat = () => {
      const a = song?.[Math.floor(n / 4) % song.length];
      play([
        a
          ? n % 4 === 0
            ? a
            : n % 2
              ? [a[0] - 12]
              : a.slice(1)
          : [n % 4 === 0 ? 112 : 105],
      ]);
      n++;
    };
    beat();
    const id = setInterval(beat, 60000 / s.bpm);
    return () => clearInterval(id);
  }, [running, s.bpm, song]);
  return (
    <div className="row">
      <Range
        name="BPM"
        value={s.bpm}
        min={35}
        max={210}
        set={(bpm) => add({ type: "settings", value: { ...s, bpm } })}
      />
      <button onClick={() => run(!running)}>
        {running ? "Stop" : song ? "Loop backing" : "Start click"}
      </button>
    </div>
  );
}
export function Diagnostics() {
  const { s } = useProfile(),
    [enabled, mic] = useState(false),
    [poly, multi] = useState(false),
    [devices, list] = useState<MediaDeviceInfo[]>([]),
    [floor, calibrate] = useState(0);
  const { frame: f, error } = useMic(enabled, poly);
  const change = (x: Partial<Settings>) =>
    add({ type: "settings", value: { ...s, ...x } });
  useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((d) => list(d.filter((x) => x.kind === "audioinput" && x.deviceId)))
      .catch(() => list([]));
  }, [!!f]);
  return (
    <>
      <div className="row">
        <button className="primary" onClick={() => mic(!enabled)}>
          {enabled ? "Stop microphone" : "Enable microphone"}
        </button>
        <button aria-pressed={poly} onClick={() => multi(!poly)}>
          Experimental chords
        </button>
      </div>
      <div className="fields">
        <Select
          name="Device"
          value={s.device}
          values={["", ...devices.map((d) => d.deviceId)]}
          labels={[
            "System input",
            ...devices.map((d, i) => d.label || "Input " + (i + 1)),
          ]}
          set={(device) => change({ device })}
        />
        <Select
          name="Channel"
          value={s.channel}
          values={[0, 1]}
          labels={["Left / mono", "Right"]}
          set={(channel) => change({ channel })}
        />
        <Range
          name="Minimum RMS"
          min={0.001}
          max={0.1}
          step={0.001}
          value={s.threshold}
          set={(threshold) => change({ threshold })}
        />
        <Range
          name="Tolerance in cents"
          min={5}
          max={50}
          value={s.tolerance}
          set={(tolerance) => change({ tolerance })}
        />
        <Range
          name="Stable frames"
          min={2}
          max={8}
          value={s.settle}
          set={(settle) => change({ settle })}
        />
      </div>
      <p>
        {poly ? "Spectral peaks" : "YIN"} · Local processing only. {error}
      </p>
      {f && (
        <>
          <meter min={0} max={1} value={f.peak} />
          <p>
            {f.rate} Hz · {f.ms.toFixed(2)} ms · RMS {f.level.toFixed(4)} ·
            Noise floor {floor || "uncalibrated"}{" "}
            {f.peak > 0.995
              ? "Clipping"
              : f.level < s.threshold
                ? "Too quiet"
                : ""}
          </p>
          <h2>
            {f.tones
              .map(
                (x) =>
                  note(x.m, true) +
                  " " +
                  x.cents +
                  "¢ (" +
                  Math.round(x.confidence * 100) +
                  "%)",
              )
              .join(" / ") || "—"}
          </h2>
          <button
            onClick={() => {
              calibrate(+f.level.toFixed(5));
              change({
                threshold: Math.min(
                  0.1,
                  Math.max(0.001, +(0.002 + f.level * 3).toFixed(3)),
                ),
              });
            }}
          >
            Sample silence to calibrate
          </button>
        </>
      )}
    </>
  );
}
export function SettingsView() {
  const { s, t, user, email, status, rows } = useProfile(),
    [msg, tell] = useState(""),
    [tune, type] = useState(label(t, true).replaceAll(" · ", " "));
  const change = (x: Partial<Settings>) =>
    add({ type: "settings", value: { ...s, ...x } });
  return (
    <>
      <h1>Settings</h1>
      <div className="panel">
        <h2>Account</h2>
        <p>
          {email || "Guest • progress stays in this browser"} · {status}
        </p>
        {client ? (
          <>
            {status !== "Connecting…" && (
              <PasswordAuth key={user} auth={client.auth} />
            )}
            {user !== "guest" && (
              <div className="row">
                <button onClick={() => sync()}>Sync now</button>
                <button onClick={() => client?.auth.signOut()}>Sign out</button>
              </div>
            )}
          </>
        ) : (
          <small>Cloud sign-in requires Supabase configuration.</small>
        )}
        <div className="row">
          <button
            onClick={() => {
              const a = document.createElement("a");
              a.download = "fretwise.json";
              a.href = URL.createObjectURL(new Blob([JSON.stringify(rows)]));
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            Export data
          </button>
          <button
            onClick={async () => {
              if (
                !confirm(
                  user === "guest"
                    ? "Erase guest progress and local repertoire?"
                    : "Permanently delete account, progress and all private scores? Files are removed first.",
                )
              )
                return;
              if (user === "guest") localStorage.removeItem(user);
              else {
                try {
                  await deleteScores(user);
                } catch (e) {
                  return tell(
                    "Could not remove private scores. Account deletion stopped. " +
                      String(e),
                  );
                }
                const { error } = await client!.rpc("delete_account");
                if (error) return tell(error.message);
                await clearCache(user);
                localStorage.removeItem("fretwise.repertoire.pending." + user);
                localStorage.removeItem("pending-" + user);
                await client!.auth.signOut({ scope: "local" });
              }
              localStorage.removeItem("fretwise.shelf." + user);
              location.reload();
            }}
          >
            {user === "guest" ? "Erase guest data" : "Delete account"}
          </button>
        </div>
        <p role="status">{msg}</p>
      </div>
      <div className="panel">
        <h2>Instrument & appearance</h2>
        <div className="fields">
          <Select
            name="Tuning"
            values={[...Object.keys(tunings), "Custom"]}
            value={s.tuning}
            set={(tuning) => change({ tuning })}
          />
          <Range
            name="Frets"
            min={12}
            max={30}
            value={s.frets}
            set={(frets) => change({ frets })}
          />
          <Range
            name="Volume"
            value={s.volume}
            min={0}
            max={100}
            set={(volume) => change({ volume })}
          />
        </div>
        {s.tuning === "Custom" && (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const custom = tune.trim().split(/\s+/).map(midi);
                if (custom.length !== 6 || custom.some((x) => x < 32 || x > 76))
                  throw Error();
                change({ custom });
              } catch {
                alert(
                  "Enter six pitches G♯1–E5, for example E2 A2 D3 G3 B3 E4",
                );
              }
            }}
          >
            <input
              aria-label="Custom tuning"
              value={tune}
              onChange={(e) => type(e.target.value)}
            />
            <button>Apply tuning</button>
          </form>
        )}
        <div className="row">
          <Listen seq={line(t)} />
          {label(t, true)}
        </div>
        <div className="row">
          <button
            aria-pressed={s.left}
            onClick={() => change({ left: !s.left })}
          >
            Left-handed
          </button>
          <button
            aria-pressed={s.light}
            onClick={() => change({ light: !s.light })}
          >
            Light theme
          </button>
        </div>
        <Clock />
      </div>
      <div className="panel">
        <h2>Audio diagnostics</h2>
        <Diagnostics />
      </div>
    </>
  );
}
