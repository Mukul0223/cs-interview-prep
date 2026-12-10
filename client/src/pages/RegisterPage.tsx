import { useState, type SubmitEvent } from "react";
import { Link, Navigate } from "react-router";
import { getFieldErrors } from "../api/fieldErrors";
import { ApiRequestError } from "../api/http";
import { useAuth } from "../auth/useAuth";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";

type FieldErrors = Partial<
  Record<"email" | "displayName" | "password", string>
>;

export function RegisterPage() {
  const { status, user, register } = useAuth();

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  if (status !== "loading" && user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    setFieldErrors({});

    try {
      await register({ email, displayName, password });
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        if (err.code === "EMAIL_TAKEN") {
          setFieldErrors({ email: err.message || "Email is already taken." });
        } else if (err.code === "VALIDATION_ERROR") {
          const mapped = getFieldErrors(err, [
            "email",
            "displayName",
            "password",
          ] as const);
          setFieldErrors(mapped);
          if (Object.keys(mapped).length === 0) {
            setFormError(
              err.message || "Please check your registration details.",
            );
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
        <h1 className="text-xl font-bold">Register</h1>
        <p className="mt-1 text-sm text-muted">
          Create an account with your email, display name, and password.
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
            label="Display name"
            name="displayName"
            autoComplete="name"
            required
            disabled={busy}
            value={displayName}
            error={fieldErrors.displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            disabled={busy}
            hint="At least 10 characters."
            value={password}
            error={fieldErrors.password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Registering..." : "Register"}
          </Button>
        </form>

        <p className="mt-4 text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-ink underline">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}
