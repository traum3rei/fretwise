import { hopSize, type Detection } from "./attack-tracker";
import { useEffect, useRef, useState } from "react";
import { hz } from "./theory";
import type { Frame } from "./dsp";
import { prefs, useData } from "./store";
let output: AudioContext | undefined,
  mute = 0;
export function outputContext() {
  const ctx = (output ??= new AudioContext());
  void ctx.resume();
  return ctx;
}
export function play(seq: number[][], beat?: number) {
  const { volume, bpm } = prefs(useData.getState().rows);
  const ctx = (output ??= new AudioContext());
  void ctx.resume();
  const dt = beat ?? 60 / bpm;
  mute = Math.max(
    mute,
    performance.now() + 1000 * ((seq.length - 1) * dt + 1.15),
  );
  const oscillators: OscillatorNode[] = [];
  seq.forEach((a, i) =>
    a.forEach((m, j) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        start = ctx.currentTime + i * dt + j * 0.012;
      oscillators.push(o);
      o.type = m >= 100 ? "sine" : "triangle";
      o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(
        (0.002 * volume) / Math.sqrt(a.length) + 0.000001,
        start + 0.006,
      );
      const duration = m >= 100 ? 0.045 : 0.86;
      g.gain.exponentialRampToValueAtTime(0.000001, start + duration);
      o.connect(g).connect(ctx.destination);
      o.start(start);
      o.stop(start + duration + 0.01);
    }),
  );
  return () => {
    for (const o of oscillators)
      try {
        o.stop();
      } catch {}
    mute = performance.now() + 240;
  };
}
export function useMic(
  enabled: boolean,
  multi: boolean,
  onNotes?: (m: number[], firstFrame: number) => void,
  mode: "standard" | "fast" | "timing" = "standard",
) {
  const { device, channel, threshold, tolerance, settle } = prefs(
    useData((s) => s.rows),
  );
  const [frame, set] = useState<Frame>(),
    [error, err] = useState("");
  const callback = useRef(onNotes);
  callback.current = onNotes;
  useEffect(() => {
    set(undefined);
    err("");
    if (!enabled) return;
    let gone = false,
      ctx: AudioContext | undefined,
      stream: MediaStream | undefined,
      w: Worker | undefined;
    const close = () => {
      w?.terminate();
      stream?.getTracks().forEach((x) => x.stop());
      if (ctx && ctx.state !== "closed") void ctx.close();
    };
    async function start() {
      if (location.protocol === "file:")
        throw Error("Microphone exercises need the hosted app.");
      if (!navigator.mediaDevices || !window.AudioWorkletNode)
        throw Error("Use HTTPS and a browser with AudioWorklet support.");
      ctx = new AudioContext();
      await ctx.resume();
      if (gone) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: device ? { exact: device } : undefined,
          channelCount: { ideal: 2 },
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
        },
      });
      if (gone) return close();
      stream.getAudioTracks()[0].onended = () =>
        err("Input disconnected. Select an input and restart the mic.");
      ctx.onstatechange = () => {
        if (!gone && ctx?.state !== "running")
          err("Audio interrupted. Toggle the mic to resume.");
      };
      await ctx.audioWorklet.addModule("/capture.js");
      if (gone) return;
      const n = new AudioWorkletNode(ctx, "capture", {
        processorOptions: {
          channel,
          hop: mode === "standard" ? 2048 : hopSize(ctx.sampleRate),
        },
      });
      w = new Worker(new URL("./listen.worker.ts", import.meta.url), {
        type: "module",
      });
      ctx.createMediaStreamSource(stream).connect(n);
      n.connect(ctx.destination);
      n.port.onmessage = ({ data: { block, end } }) => {
        if (!ctx || gone) return;
        const stamp = performance.now() + 1000 * (end - ctx.currentTime);
        w?.postMessage(
          {
            block,
            stamp,
            rate: ctx.sampleRate,
            multi,
            threshold,
            tolerance,
            fast: mode !== "standard",
          },
          [block.buffer],
        );
      };
      let firstFrame = 0,
        previous = "",
        count = 0,
        sent = "",
        quiet = 0;
      w.onerror = () => err("Analysis unavailable. Switch to touch.");
      w.onmessage = ({ data: f }: { data: Detection }) => {
        if (gone) return;
        set(f);
        if (mode !== "standard") {
          const when = mode === "timing" ? f.attack : f.hit;
          if (
            when !== undefined &&
            when > mute &&
            performance.now() - f.stamp < 250
          )
            callback.current?.(
              mode === "timing" ? [] : f.tones.map((t) => t.m),
              when,
            );
          return;
        }
        if (
          performance.now() < mute ||
          f.level < threshold ||
          f.peak > 0.995 ||
          !f.tones.length ||
          f.tones.some(
            (x) => x.confidence < 0.72 || Math.abs(x.cents) > tolerance,
          )
        ) {
          count = 0;
          if (++quiet >= 2) sent = "";
          return;
        }
        quiet = 0;
        const ms = f.tones.map((x) => x.m),
          k = ms.join();
        if (f.onset) {
          sent = "";
          count = 0;
        }
        count = k === previous ? count + 1 : 1;
        if (count === 1) firstFrame = f.stamp;
        previous = k;
        if (count >= settle && sent !== k) {
          sent = k;
          callback.current?.(ms, firstFrame);
        }
      };
    }
    start().catch((e) => {
      close();
      if (!gone) err(e.message + " • Check permission or use touch.");
    });
    return () => {
      gone = true;
      close();
    };
  }, [enabled, mode, multi, device, channel, threshold, tolerance, settle]);
  return { frame, error };
}
