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
  const fakeParam = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  vi.stubGlobal(
    "AudioContext",
    class {
      currentTime = 0;
      resume() {}
      createOscillator() {
        return {
          frequency: { value: 0 },
          connect: (g: unknown) => g,
          start() {},
          stop() {},
        };
      }
      createGain() {
        return { gain: fakeParam, connect() {} };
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
});
