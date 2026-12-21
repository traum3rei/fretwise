import { it, expect, vi } from "vitest";
// @ts-ignore local DOM test harness
import { JSDOM } from "jsdom";
it("navigates, passes a lesson and stores attempts", async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "https://localhost/" });
  for (const k of [
    "location",
    "window",
    "document",
    "localStorage",
    "navigator",
    "HTMLElement",
    "Node",
    "Event",
    "DOMParser",
  ])
    vi.stubGlobal(k, dom.window[k]);
  window.scrollTo = () => {};
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
  await import("../src/main");
  const wait = async () => new Promise((r) => setTimeout(r, 25));
  const button = (name: string) =>
    Array.from(document.querySelectorAll("button")).find(
      (b) =>
        b.textContent.trim() === name || b.getAttribute("aria-label") === name,
    )!;
  const click = async (name: string) => {
    expect(button(name), name).toBeTruthy();
    button(name).click();
    await wait();
  };
  await wait();
  expect(document.querySelectorAll(".course").length).toBe(12);
  await click("Start lesson");
  await click("Start exercise");
  for (let i = 0; i < 3; i++) {
    const id = document
      .querySelector("[role=button] circle")!
      .parentElement!.getAttribute("aria-label")!;
    const answer = "EBGDAE"[Number(id.split(" ")[1]) - 1];
    await click(answer);
    if (i < 2) await click("Next question →");
  }
  await click("Finish lesson");
  expect(JSON.parse(localStorage.guest)).toHaveLength(3);
  await click("Practice");
  await vi.waitFor(() => expect(button("Start practice")).toBeTruthy());
  await click("Start practice");
  await click("Back");
  let seconds = 0;
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) =>
    setTimeout(fn, 10),
  );
  vi.stubGlobal("cancelAnimationFrame", clearTimeout);
  const scheduled: number[] = [];
  const fakeParam = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  vi.stubGlobal(
    "AudioContext",
    class {
      get currentTime() {
        return seconds;
      }
      resume() {}
      createOscillator() {
        return {
          frequency: { ...fakeParam, value: 0 },
          connect: (g: unknown) => g,
          start(at: number) {
            scheduled.push(at);
          },
          stop() {},
        };
      }
      createGain() {
        return { gain: fakeParam, connect() {}, disconnect() {} };
      }
    },
  );
  const select = document.querySelector("select")!;
  select.value = "Locate a note";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  await click("Start practice");
  for (let n = 0; n < 10; n++) {
    const c = document.querySelector('[aria-label="String 2 fret 1"]')!;
    c.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    await wait();
    await click(n === 9 ? "Finish session" : "Next question →");
  }
  expect(JSON.parse(localStorage.guest)).toHaveLength(13);
  await click("Review");
  await click("Review 2 concepts");
  expect(document.body.textContent).toContain("Review 1 / 2");
  await click("Explore");
  expect(document.querySelector(".neck")).toBeTruthy();
  await click("Progress");
  expect(document.body.textContent).toContain("100%");
  await click("Settings");
  await click("Light theme");
  expect(document.documentElement.classList.contains("light")).toBe(true);

  await click("Technique");
  await vi.waitFor(() => expect(button("Routines")).toBeTruthy());
  document.querySelector<HTMLButtonElement>(".studio .course")!.click();
  await wait();
  document.querySelector<HTMLButtonElement>(".studio .strip")!.click();
  await wait();
  expect(document.querySelector(".score")).toBeTruthy();
  await click("Loop");
  document.querySelector<HTMLButtonElement>(".trainer .primary")!.click();
  await wait();
  seconds += 100;
  await vi.waitFor(() => expect(button("Clean & relaxed")).toBeTruthy());
  await click("Clean & relaxed");
  expect(JSON.parse(localStorage.guest).at(-1).data.type).toBe("technique");
  await click("Ear");
  await vi.waitFor(() =>
    expect(document.body.textContent).toContain("Intervals in motion"),
  );
  document.querySelectorAll<HTMLButtonElement>(".strip")[2].click();
  await wait();
  expect(button("Major 2nd")).toBeFalsy();
  await click("Listen");
  seconds += 100;
  await vi.waitFor(() => expect(button("Major 2nd")).toBeTruthy());
  await click("Major 2nd");
  expect(JSON.parse(localStorage.guest).at(-1).data.value.method).toBe(
    "recognition",
  );
  await click("Next phrase");
  expect(button("Major 2nd")).toBeFalsy();

  await click("Technique");
  const action = "Import Guitar Pro / MusicXML";
  await vi.waitFor(() => expect(button(action)).toBeTruthy());
  await click(action);
  const picker = () =>
    document.querySelector<HTMLInputElement>("input[type=file]");
  await vi.waitFor(() => expect(picker()?.accept.split(",")).toContain(".gp5"));
  expect(localStorage.getItem("fretwise.shelf.guest")).toBeNull();
  await click("Repertoire");
  await click(action);
  const xml =
    "<score-partwise><part>" +
    "<measure><note><grace/><pitch><step>D</step><octave>4</octave></pitch></note><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration></note></measure>".repeat(
      120,
    ) +
    "</part></score-partwise>";
  Object.defineProperty(picker()!, "files", {
    value: [new File([xml], "Sunrise.musicxml")],
  });
  picker()!.dispatchEvent(new Event("change", { bubbles: true }));
  await vi.waitFor(() => expect(button("Save and practice")).toBeTruthy());
  expect(document.body.textContent).toContain("120 of 120 measures");
  expect(document.body.textContent).toContain("120 grace attacks included");
  await click("Save and practice");
  expect(document.querySelector(".trainer h1")?.textContent).toContain(
    "Sunrise",
  );
  const shelf = JSON.parse(localStorage.getItem("fretwise.shelf.guest")!);
  expect(shelf.clips[0].study.bars).toHaveLength(120);
  expect(document.querySelector(".score .grace strong")?.textContent).toBe("3");
  await click("Next");
  await click("Next");
  expect(document.querySelector(".score")?.textContent).toContain("M120");
  scheduled.length = 0;
  await click("Listen");
  await wait();
  expect(scheduled.length).toBeGreaterThan(0);
  expect(scheduled.length).toBeLessThan(5);
  scheduled.length = 0;
  seconds += 300;
  // At this simulated barline the grace sounds 90 ms ahead of both
  // the metronome and the principal note.
  await vi.waitFor(() => expect(scheduled).toHaveLength(3));
  const times = scheduled
    .map((t) => Math.round((t - seconds) * 1000))
    .sort((a, b) => a - b);
  expect(times).toEqual([0, 90, 90]);
  await vi.waitFor(() =>
    expect(document.querySelector(".grace[aria-current=true]")).toBeTruthy(),
  );
  seconds += 0.1;
  await vi.waitFor(() =>
    expect(
      document.querySelector(".score .track:not(.grace)[aria-current=true]"),
    ).toBeTruthy(),
  );
  await click("Stop");
  expect(shelf.songs).toHaveLength(1);
  expect(shelf.clips[0].song).toBe(shelf.songs[0].id);
});
