import { it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore local DOM test harness
import { JSDOM } from "jsdom";

it.each(["confirmation", "magic_link"])(
  "uses a code without a redirect in %s",
  (name) => {
    const body = readFileSync("supabase/templates/" + name + ".html", "utf8");
    expect(body).toContain("{{ .Token }}");
    expect(body).not.toMatch(/ConfirmationURL|TokenHash|href=/i);
  },
);

it.each(["new", "existing"])(
  "verifies a %s account in place through Supabase JS",
  async (kind) => {
    vi.resetModules();
    const dom = new JSDOM('<div id="root"></div>', {
      url: "https://fretwise.test/",
    });
    for (const k of [
      "location",
      "window",
      "document",
      "sessionStorage",
      "localStorage",
      "navigator",
      "HTMLElement",
      "Node",
      "Event",
      "HTMLInputElement",
    ])
      vi.stubGlobal(k, dom.window[k]);
    window.scrollTo = () => {};
    vi.stubEnv(
      "VITE_SUPABASE_URL",
      "https://otp-test-" + kind + ".supabase.co",
    );
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "test-public");
    const email = kind + "@example.test",
      id = kind + "-id";
    const saved = {
      id: "progress",
      at: 100,
      data: { type: "settings", value: { bpm: 117 } },
    };
    const sent: Record<string, unknown>[] = [];
    const attempts: Record<string, unknown>[] = [];
    const response = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          "Content-Type": "application/json",
          "X-Supabase-Api-Version": "2024-01-01",
        },
      });
    let release = () => {};
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        const u = new URL(String(url));
        const body = JSON.parse(String(init?.body || "{}"));
        if (u.pathname === "/auth/v1/otp") {
          sent.push({ ...body, redirect: u.searchParams.get("redirect_to") });
          await pending;
          return response({});
        }
        if (u.pathname === "/auth/v1/verify") {
          attempts.push(body);
          if (body.token !== "012345")
            return response(
              {
                code: "otp_expired",
                message: "Token has expired or is invalid",
              },
              403,
            );
          return response({
            access_token: "test-access",
            token_type: "bearer",
            expires_in: 3600,
            refresh_token: "test-refresh",
            user: {
              id,
              email,
              app_metadata: { provider: "email" },
              user_metadata: {},
              aud: "authenticated",
              created_at:
                kind === "new"
                  ? new Date().toISOString()
                  : "2024-01-01T00:00:00Z",
            },
          });
        }
        if (
          u.pathname === "/rest/v1/events" &&
          u.searchParams.get("owner") === "eq." + id
        )
          return response(kind === "new" ? [] : [saved]);
        throw Error("Unexpected request " + u.pathname);
      }),
    );
    const { useData, client } = await import("../src/store");
    const { createRoot } = await import("react-dom/client");
    const { createElement } = await import("react");
    const { SettingsView } = await import("../src/settings");
    const root = createRoot(document.getElementById("root")!);
    const button = (name: string) =>
      Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent === name,
      )!;
    const field = () =>
      document.querySelector("form input") as HTMLInputElement;
    const fill = async (v: string) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(field(), v);
      field().dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 5));
    };
    try {
      root.render(createElement(SettingsView));
      await vi.waitFor(() => expect(button("Send sign-in code")).toBeTruthy());
      await fill(email);
      button("Send sign-in code").click();
      await vi.waitFor(() => expect(button("Sending…").disabled).toBe(true));
      release();
      await vi.waitFor(() =>
        expect(field().autocomplete).toBe("one-time-code"),
      );
      expect(field().inputMode).toBe("numeric");
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({
        email,
        create_user: true,
        redirect: null,
      });
      expect(
        button("Resend in 60s")?.disabled || button("Resend in 59s")?.disabled,
      ).toBe(true);
      await fill("123456");
      button("Verify code").click();
      await vi.waitFor(() =>
        expect(document.querySelector("[role=alert]")?.textContent).toContain(
          "invalid or expired",
        ),
      );
      expect(useData.getState().user).toBe("guest");
      expect(field().value).toBe("");
      const original = Date.now();
      const clock = vi.spyOn(Date, "now").mockReturnValue(original + 61000);
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.waitFor(() => expect(button("Resend code")).toBeTruthy());
      button("Resend code").click();
      await vi.waitFor(() =>
        expect(document.body.textContent).toContain("New code sent"),
      );
      expect(sent.length).toBe(2);
      clock.mockRestore();
      await fill("012 345");
      button("Verify code").click();
      await vi.waitFor(() => expect(useData.getState().status).toBe("Synced"));
      expect(attempts.at(-1)).toMatchObject({
        type: "email",
        email,
        token: "012345",
      });
      expect(useData.getState().user).toBe(id);
      expect(useData.getState().rows).toEqual(kind === "new" ? [] : [saved]);
      expect(
        JSON.parse(localStorage.getItem("sb-otp-test-" + kind + "-auth-token")!)
          .user.id,
      ).toBe(id);
      expect(sessionStorage.getItem("fretwise.emailChallenge")).toBeNull();
      expect(location.href).toBe("https://fretwise.test/");
    } finally {
      root.unmount();
      await new Promise((r) => setTimeout(r, 25));
      client?.auth.stopAutoRefresh();
      dom.window.close();
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    }
  },
);
