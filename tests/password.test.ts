import { it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
// @ts-ignore local DOM test harness
import { JSDOM } from "jsdom";

it("uses the built-in mail templates with email confirmation enabled", () => {
  const config = readFileSync("supabase/config.jsonc", "utf8");
  const email = config.slice(
    config.indexOf('"email": {'),
    config.indexOf('"sms": {'),
  );
  expect(email).toContain('"enable_confirmations": true');
  expect(email).not.toMatch(/^\s*"(template|smtp)"\s*:/m);
});
it.each(["new", "existing", "recovery", "reset", "expired"])(
  "handles %s through Supabase JS",
  async (kind) => {
    vi.resetModules();
    const dom = new JSDOM('<div id="root"></div>', {
      url:
        "https://fretwise.test/" +
        (kind === "recovery"
          ? "#access_token=mock-token&refresh_token=mock-refresh&expires_in=3600&token_type=bearer&type=recovery"
          : kind === "expired"
            ? "#error=access_denied&error_code=otp_expired"
            : ""),
    });
    for (const k of [
      "location",
      "history",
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
      "https://password-test-" + kind + ".supabase.co",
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
    const user = {
      id,
      email,
      app_metadata: { provider: "email" },
      user_metadata: {},
      aud: "authenticated",
      created_at: "2024-01-01T00:00:00Z",
    };
    const session = {
      access_token: "test-access",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: "test-refresh",
      user,
    };
    const storageKey = "sb-password-test-" + kind + "-auth-token";
    if (kind === "existing")
      localStorage.setItem(storageKey, JSON.stringify(session));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        const u = new URL(String(url));
        const body = JSON.parse(String(init?.body || "{}"));
        const path = u.pathname;
        if (
          path === "/auth/v1/signup" ||
          path === "/auth/v1/resend" ||
          path === "/auth/v1/recover"
        ) {
          sent.push({
            path,
            ...body,
            redirect: u.searchParams.get("redirect_to"),
          });
          return response(path.endsWith("signup") ? user : {});
        }
        if (path === "/auth/v1/token") {
          attempts.push({
            ...body,
            grant: u.searchParams.get("grant_type"),
            redirect: u.searchParams.get("redirect_to"),
          });
          if (body.password === "mistyped")
            return response(
              { code: "invalid_credentials", message: "Wrong credentials" },
              400,
            );
          return response(session);
        }
        if (path === "/auth/v1/logout") return response({});
        if (path === "/auth/v1/user") {
          if (init.method === "PUT") attempts.push({ path, ...body });
          return response(user);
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
    const field = (name: string) =>
      document.querySelector<HTMLInputElement>(
        'form input[name="' + name + '"]',
      )!;
    const fill = async (name: string, v: string) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(field(name), v);
      field(name).dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    };
    const click = async (name: string) => {
      await vi.waitFor(() => expect(button(name)).toBeTruthy());
      button(name).click();
      await new Promise((r) => setTimeout(r, 10));
    };
    const contains = async (text: string) =>
      vi.waitFor(() => expect(document.body.textContent).toContain(text));
    const password = "example phrase 123!";
    try {
      root.render(createElement(SettingsView));
      if (kind === "expired") {
        await contains("invalid or expired");
        await click("Forgot password?");
        await contains("Send reset link");
        return;
      }
      if (kind === "existing" || kind === "recovery") {
        await vi.waitFor(() =>
          expect(useData.getState().status).toBe("Synced"),
        );
        if (kind === "existing") await click("Set or change password");
        await contains("Choose a new password");
        await fill("password", password);
        await fill("confirm", "mismatch");
        await click("Save password");
        await contains("Passwords do not match");
        expect(attempts).toHaveLength(0);
        await fill("confirm", password);
        await click("Save password");
        await contains("Password saved");
        expect(attempts).toEqual([
          expect.objectContaining({ path: "/auth/v1/user", password }),
        ]);
        expect(sent).toHaveLength(0);
        if (kind === "existing") {
          await click("Sign out");
          await contains("Forgot password?");
          await fill("email", email);
          await fill("password", password);
          await click("Sign in");
          await vi.waitFor(() =>
            expect(useData.getState().status).toBe("Synced"),
          );
          expect(attempts.at(-1)).toMatchObject({
            email,
            password,
            grant: "password",
            redirect: null,
          });
          expect(location.href).toBe("https://fretwise.test/");
        }
      } else {
        await contains("Forgot password?");
        await fill("email", email);
        if (kind === "reset") {
          await click("Forgot password?");
          await click("Send reset link");
          await contains("If an account exists");
          expect(sent[0]).toMatchObject({
            email,
            path: "/auth/v1/recover",
            redirect: "https://fretwise.test/",
          });
          return;
        }
        await click("Create account");
        expect(field("password").autocomplete).toBe("new-password");
        await fill("password", password);
        await fill("confirm", password);
        await click("Create account");
        await contains("Check your inbox");
        expect(useData.getState().user).toBe("guest");
        expect(sent[0]).toMatchObject({
          email,
          password,
          path: "/auth/v1/signup",
        });
        await click("Resend confirmation");
        await contains("new confirmation link");
        expect(sent[1]).toMatchObject({ email, type: "signup" });
        expect(field("password").autocomplete).toBe("current-password");
        await fill("password", "mistyped");
        await click("Sign in");
        await contains("Email or password is incorrect");
        await fill("password", password);
        await click("Sign in");
        await vi.waitFor(() =>
          expect(useData.getState().status).toBe("Synced"),
        );
        expect(attempts.at(-1)).toMatchObject({
          email,
          password,
          grant: "password",
          redirect: null,
        });
        expect(location.href).toBe("https://fretwise.test/");
      }
      expect(useData.getState().user).toBe(id);
      expect(useData.getState().rows).toEqual(kind === "new" ? [] : [saved]);
      expect(JSON.parse(localStorage.getItem(storageKey)!).user.id).toBe(id);
      expect(localStorage.getItem(storageKey)).not.toContain(password);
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
