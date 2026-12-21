import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

const pendingKey = "fretwise.emailChallenge";
type Challenge = { email: string; sent: number };

function resume(): Challenge | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) || "null");
    if (
      typeof saved?.email === "string" &&
      Number.isFinite(saved.sent) &&
      Date.now() - saved.sent < 3600000
    )
      return saved;
    sessionStorage.removeItem(pendingKey);
  } catch {
    /* Storage is optional for the code screen. */
  }
  return null;
}

function remember(value: Challenge | null) {
  try {
    if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value));
    else sessionStorage.removeItem(pendingKey);
  } catch {
    /* The component still retains the pending address. */
  }
}

type Auth = Pick<SupabaseClient["auth"], "signInWithOtp" | "verifyOtp">;
export function EmailOtp({ auth }: { auth: Auth }) {
  const [challenge, setChallenge] = useState(resume);
  const [email, setEmail] = useState(challenge?.email ?? "");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const input = useRef<HTMLInputElement>(null);
  const seconds = challenge
    ? Math.max(0, Math.ceil((challenge.sent + 60000 - now) / 1000))
    : 0;
  useEffect(() => {
    if (!seconds) return;
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [challenge, seconds > 0]);
  useEffect(() => {
    if (challenge && !busy) input.current?.focus();
  }, [challenge, busy]);

  async function submit(action: "send" | "verify") {
    if (busy || (action === "send" && seconds)) return;
    setError("");
    setNotice("");
    if (action === "verify" && !/^\d{6,10}$/.test(token)) {
      setError("Enter the complete numeric code from your email.");
      input.current?.focus();
      return;
    }
    const address = challenge?.email ?? email.trim();
    setBusy(action);
    try {
      if (action === "send") {
        const { error } = await auth.signInWithOtp({
          email: address,
          options: { shouldCreateUser: true },
        });
        if (error) throw error;
        const next = { email: address, sent: Date.now() };
        setNow(next.sent);
        remember(next);
        setChallenge(next);
        setToken("");
        if (challenge) setNotice("New code sent. Use the most recent email.");
      } else {
        const { data, error } = await auth.verifyOtp({
          email: address,
          token,
          type: "email",
        });
        if (error) throw error;
        if (!data.session) {
          setError("Sign-in was not completed. Request a new code.");
          return;
        }
        remember(null);
        setToken("");
        // Supabase persists the session and notifies the existing account store.
      }
    } catch (reason) {
      const { status, code } = (reason ?? {}) as {
        status?: number;
        code?: string;
      };
      if (status === 429 || code === "over_email_send_rate_limit") {
        setError("Too many requests. Wait a minute before trying again.");
      } else if (
        action === "verify" &&
        (code === "otp_expired" ||
          status === 400 ||
          status === 403 ||
          status === 422)
      ) {
        setToken("");
        setError(
          "That code is invalid or expired. Try the latest code or request a new one.",
        );
      } else if (code === "signup_disabled") {
        setError("New accounts are disabled. Try an existing account.");
      } else {
        setError(
          action === "send"
            ? "Could not send a code. Check your connection and try again."
            : "Could not verify the code. Check your connection and try again.",
        );
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <form
      className="emailOtp"
      aria-busy={!!busy}
      onSubmit={(e) => {
        e.preventDefault();
        void submit(challenge ? "verify" : "send");
      }}
    >
      {challenge ? (
        <>
          <h3>Check your email</h3>
          <p>
            Enter the code sent to <strong>{challenge.email}</strong> here in
            Fretwise.
          </p>
          <label>
            Verification code
            <input
              ref={input}
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              required
              readOnly={!!busy}
              value={token}
              aria-describedby="otp-feedback"
              onChange={(e) => setToken(e.target.value.replace(/[\s-]/g, ""))}
            />
          </label>
          <button className="primary" disabled={!!busy || !token}>
            {busy === "verify" ? "Verifying…" : "Verify code"}
          </button>
          <div className="row">
            <button
              type="button"
              disabled={!!busy || seconds > 0}
              onClick={() => void submit("send")}
            >
              {busy === "send"
                ? "Sending…"
                : seconds
                  ? "Resend in " + seconds + "s"
                  : "Resend code"}
            </button>
            <button
              type="button"
              className="bare"
              disabled={!!busy}
              onClick={() => {
                remember(null);
                setChallenge(null);
                setToken("");
                setError("");
                setNotice("");
              }}
            >
              Change email
            </button>
          </div>
        </>
      ) : (
        <>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              name="email"
              autoCapitalize="none"
              required
              placeholder="you@example.com"
              value={email}
              readOnly={!!busy}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button className="primary" disabled={!!busy}>
            {busy ? "Sending…" : "Send sign-in code"}
          </button>
          <small>
            Use the same email to return to your account. Guest history stays
            separate.
          </small>
        </>
      )}
      <div id="otp-feedback">
        {error ? (
          <span role="alert">{error}</span>
        ) : (
          <span role="status">{notice}</span>
        )}
      </div>
    </form>
  );
}
