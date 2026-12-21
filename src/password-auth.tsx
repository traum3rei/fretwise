import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useData } from "./store";

type Mode = "login" | "signup" | "recover" | "update" | "closed";
type Auth = SupabaseClient["auth"];
const actions = {
  login: "Sign in",
  signup: "Create account",
  recover: "Send reset link",
  update: "Save password",
  closed: "Set or change password",
};

function explain(reason: unknown) {
  const { code, status } = (reason ?? {}) as { code?: string; status?: number };
  if (status === 429) return "Too many requests. Wait before trying again.";
  switch (code) {
    case "invalid_credentials":
      return "Email or password is incorrect. If you previously used email codes, choose Forgot password.";
    case "email_not_confirmed":
      return "Confirm your email before signing in. Check your inbox or resend the confirmation.";
    case "weak_password":
      return "Choose a stronger password with more characters and a mix of letters, numbers and symbols.";
    case "same_password":
      return "Choose a password different from your current one.";
    case "reauthentication_needed":
    case "reauthentication_not_valid":
    case "session_not_found":
      return "A recent sign-in is required. Sign in again or use Forgot password.";
    case "signup_disabled":
      return "Registration is currently disabled.";
    case "email_address_not_authorized":
      return "This project's email service cannot deliver to that address. Contact the project owner.";
    case "user_already_exists":
      return "Try signing in or requesting a password reset.";
    default:
      return "Could not complete the request. Check your connection and try again.";
  }
}

export function PasswordAuth({ auth }: { auth: Auth }) {
  const { user, email: account, callback } = useData();
  const signedIn = user !== "guest";
  const [mode, change] = useState<Mode>(
    signedIn ? (callback === "recovery" ? "update" : "closed") : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, confirm] = useState("");
  const [busy, wait] = useState<"submit" | "resend" | null>(null);
  const [notice, notify] = useState("");
  const [error, warn] = useState(
    callback === "expired"
      ? "This email link is invalid or expired. Request a fresh link."
      : "",
  );
  const [resend, offer] = useState(false);
  useEffect(() => {
    if (signedIn && callback === "recovery") change("update");
  }, [callback, signedIn]);
  const creating = mode === "signup" || mode === "update";
  function move(next: Mode) {
    change(next);
    setPassword("");
    confirm("");
    warn("");
    notify("");
    offer(false);
    useData.setState({ callback: null });
  }
  async function submit(action: "submit" | "resend") {
    if (busy) return;
    warn("");
    notify("");
    if (creating && password !== repeat) {
      warn("Passwords do not match.");
      return;
    }
    const address = email.trim();
    wait(action);
    try {
      if (action === "resend") {
        const { error } = await auth.resend({
          type: "signup",
          email: address,
          options: { emailRedirectTo: location.origin + "/" },
        });
        if (error) throw error;
        notify("Check your inbox for a new confirmation link.");
      } else if (mode === "login") {
        const { error } = await auth.signInWithPassword({
          email: address,
          password,
        });
        if (error) throw error;
      } else if (mode === "signup") {
        const { error } = await auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo: location.origin + "/" },
        });
        if (error) throw error;
        move("login");
        offer(true);
        notify(
          "Check your inbox to confirm your email, then return here to sign in. Already have an account? Use your existing password or reset it.",
        );
      } else if (mode === "recover") {
        const { error } = await auth.resetPasswordForEmail(address, {
          redirectTo: location.origin + "/",
        });
        if (error) throw error;
        move("login");
        notify(
          "If an account exists, check your email for a reset link. After saving a password, return here to sign in.",
        );
      } else if (mode === "update") {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        move("closed");
        notify(
          "Password saved. You can now sign in with this email and password on your other devices.",
        );
      }
    } catch (reason) {
      if ((reason as { code?: string })?.code === "email_not_confirmed")
        offer(true);
      warn(explain(reason));
    } finally {
      wait(null);
    }
  }
  return (
    <form
      className="passwordAuth"
      aria-busy={!!busy}
      onSubmit={(e) => {
        e.preventDefault();
        if (mode !== "closed") void submit("submit");
      }}
    >
      {mode === "closed" ? (
        <button type="button" onClick={() => move("update")}>
          {actions.closed}
        </button>
      ) : (
        <>
          {mode !== "login" && (
            <h3>
              {mode === "signup"
                ? "Create an account"
                : mode === "recover"
                  ? "Reset your password"
                  : "Choose a new password"}
            </h3>
          )}
          {signedIn ? (
            <input
              type="hidden"
              name="username"
              autoComplete="username"
              value={account}
            />
          ) : (
            <label>
              Email address
              <input
                required
                type="email"
                name="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                readOnly={!!busy}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  offer(false);
                  warn("");
                  notify("");
                }}
              />
            </label>
          )}
          {mode !== "recover" && (
            <label>
              {creating ? "New password" : "Password"}
              <input
                name="password"
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                value={password}
                required
                minLength={creating ? 8 : undefined}
                readOnly={!!busy}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {creating && (
            <>
              <small>Use at least 8 characters.</small>
              <label>
                Confirm password
                <input
                  type="password"
                  name="confirm"
                  required
                  autoComplete="new-password"
                  readOnly={!!busy}
                  value={repeat}
                  onChange={(e) => confirm(e.target.value)}
                />
              </label>
            </>
          )}
          <button type="submit" className="primary" disabled={!!busy}>
            {busy === "submit" ? "Please wait…" : actions[mode]}
          </button>
          <div className="row">
            {mode === "login" ? (
              <>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => move("signup")}
                >
                  Create account
                </button>
                <button
                  type="button"
                  className="bare"
                  disabled={!!busy}
                  onClick={() => move("recover")}
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!!busy}
                onClick={() => move(signedIn ? "closed" : "login")}
              >
                {signedIn ? "Cancel" : "Back to sign in"}
              </button>
            )}
            {resend && (
              <button
                type="button"
                disabled={!!busy || !email}
                onClick={() => void submit("resend")}
              >
                {busy === "resend" ? "Sending…" : "Resend confirmation"}
              </button>
            )}
          </div>
          {mode === "login" && (
            <small>
              Previously used an email code? Use Forgot password to keep your
              account and progress.
            </small>
          )}
        </>
      )}
      {error && <span role="alert">{error}</span>}
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
