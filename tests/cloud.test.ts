import { it, expect, vi } from "vitest";
import { settings, type Entry } from "../src/progress";
const mock = vi.hoisted(() => ({
  auth: vi.fn(),
  push: vi.fn(),
  read: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { onAuthStateChange: mock.auth },
    from: () => ({
      upsert: mock.push,
      select() {
        return this;
      },
      eq() {
        return this;
      },
      order() {
        return this;
      },
      range: mock.read,
    }),
  }),
}));
it("queues writes, retries with the original id, restores remote entries and separates accounts", async () => {
  vi.useFakeTimers();
  const store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k),
    setItem: (k: string, v: string) => store.set(k, v),
  });
  vi.stubGlobal("window", { addEventListener: vi.fn() });
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public");
  const { useData, add, sync } = await import("../src/store");
  const sign = mock.auth.mock.calls[0][0];
  sign("SIGNED_IN", { user: { id: "alice" } });
  mock.push
    .mockResolvedValueOnce({ error: "offline" })
    .mockResolvedValue({ error: null });
  mock.read.mockResolvedValue({
    data: [
      {
        id: "elsewhere",
        at: 10,
        data: { type: "settings", value: settings },
      } as Entry,
    ],
  });
  add({ type: "settings", value: settings });
  await Promise.resolve();
  expect(useData.getState().status).toMatch(/queued/);
  await sync();
  expect(mock.push.mock.calls[0]).toEqual(mock.push.mock.calls[1]);
  expect(mock.push.mock.calls[0][0][0].owner).toBe("alice");
  expect(useData.getState().rows).toHaveLength(2);
  expect(store.get("pending-alice")).toBe("[]");
  add({
    type: "ear",
    value: {
      unit: 2,
      seed: 77,
      level: 2,
      method: "recognition",
      score: 1,
      ms: 4500,
      label: "Perfect 5th",
      reproduce: false,
    },
  });
  await vi.advanceTimersByTimeAsync(0);
  add({
    type: "technique",
    value: {
      id: "gears",
      group: 9,
      bpm: 75,
      division: 4,
      nps: 3,
      ms: 8000,
      grade: "clean",
      full: true,
      shift: 0,
      first: 0,
      last: 1,
      session: "test",
    },
  });
  await vi.advanceTimersByTimeAsync(0);
  expect(
    mock.push.mock.calls
      .slice(-2)
      .map(([batch]) => [batch[0].owner, batch[0].data.type]),
  ).toEqual([
    ["alice", "ear"],
    ["alice", "technique"],
  ]);
  expect(store.get("pending-alice")).toBe("[]");
  sign("SIGNED_IN", { user: { id: "bob" } });
  expect(useData.getState().rows).toEqual([]);
  sign("SIGNED_OUT", null);
  expect(useData.getState().user).toBe("guest");
  vi.useRealTimers();
});
