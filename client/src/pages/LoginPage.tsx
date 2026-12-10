import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { getFieldErrors } from "../api/fieldErrors";
import { ApiRequestError } from "../api/http";
import { useAuth } from "../auth/useAuth";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";

type FieldErrors = Partial<Record<"email" | "password", string>>;

function getRedirectPath(state: unknown): string {
  if (state && typeof state === "object" && "from" in state) {
    const from = (state as { from?: unknown }).from;
    if (typeof from === "string" && from.startsWith("/")) {
      return from;
    }
    if (
      from &&
      typeof from === "object" &&
      "pathname" in from &&
      typeof (from as { pathname?: unknown }).pathname === "string"
    ) {
      return (from as { pathname: string }).pathname;
    }
  }
  return "/";
}

export function LoginPage() {
  const { status, user, login } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const redirectTo = getRedirectPath(location.state);
  if (status !== "loading" && user) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    setFieldErrors({});

    try {
      await login({ email, password });
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        if (err.code === "INVALID_CREDENTIALS") {
          setFormError(err.message || "Invalid email or password.");
        } else if (err.code === "VALIDATION_ERROR") {
          const mapped = getFieldErrors(err, ["email", "password"] as const);
          setFieldErrors(mapped);
          if (Object.keys(mapped).length === 0) {
            setFormError(err.message || "Please check your input.");
          }
        } else {
          setFormError(`${err.status} ${err.code}: ${err.message}`);
        }
      } else if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError(String(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <section className="rounded-sm bg-surface p-6">
        <h1 className="text-xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">
          Sign in to continue to your account.
        </p>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-sm border border-error bg-bg p-3 text-sm text-error"
          >
            <strong>Error:</strong> {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={busy}
            value={email}
            error={fieldErrors.email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={busy}
            value={password}
            error={fieldErrors.password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-4 text-sm text-muted">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-ink underline">
            Register
          </Link>
        </p>
      </section>
    </div>
  );
}
