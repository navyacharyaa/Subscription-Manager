import { useEffect, useRef, useState } from "react";
import { CircleAlert, Repeat } from "lucide-react";
import { login, register } from "../../api";
import { hasSessionExpired, setSession } from "../../session";
import Button from "../ui/Button";
import { Field, Input } from "../ui/Field";

const MIN_PASSWORD = 8; // matches the backend

const MODES = {
  login: {
    title: "Sign in",
    submit: "Sign in",
    submitting: "Signing in…",
    switchText: "New here?",
    switchLabel: "Create an account",
  },
  register: {
    title: "Create your account",
    submit: "Create account",
    submitting: "Creating account…",
    switchText: "Already have an account?",
    switchLabel: "Sign in",
  },
};

const validate = (mode, email, password) => {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required";
  if (!password) errors.password = "Password is required";
  else if (mode === "register" && password.length < MIN_PASSWORD) {
    errors.password = `Password must be at least ${MIN_PASSWORD} characters`;
  }
  return errors;
};

// Shown instead of the app while signed out: sign in, or create an account.
export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(() =>
    hasSessionExpired() ? "Your session has expired. Please sign in again." : null,
  );
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);
  const text = MODES[mode];

  // Take keyboard and screen-reader users to the first problem.
  useEffect(() => {
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const switchMode = () => {
    setMode(mode === "login" ? "register" : "login");
    setErrors({});
    setFailure(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problems = validate(mode, email, password);
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length > 0) return;

    setSubmitting(true);
    try {
      const send = mode === "login" ? login : register;
      setSession(await send({ email: email.trim(), password })); // the app replaces this page
    } catch (err) {
      const data = err?.response?.data;
      if (data?.errors) setErrors(data.errors);
      else if (err?.response?.status === 401) setFailure("Wrong email or password.");
      else if (err?.response?.status === 429) {
        setFailure(data?.detail || "Too many sign-in attempts. Try again later.");
      } else setFailure("Couldn't reach the server. Check that it's running and try again.");
      setSubmitting(false);
    }
  };

  const fieldProps = (field, value, setValue) => ({
    id: `auth-${field}`,
    value,
    onChange: (e) => setValue(e.target.value),
    required: true,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `auth-${field}-error` : undefined,
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="mb-6 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
          <Repeat className="size-5" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Subscription Manager</span>
      </div>

      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-card">
        <h1 className="text-xl font-semibold tracking-tight">{text.title}</h1>
        <div role="alert">
          {failure && (
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm text-danger-soft-fg">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {failure}
            </p>
          )}
        </div>

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <Field label="Email" htmlFor="auth-email" error={errors.email} errorId="auth-email-error">
            <Input {...fieldProps("email", email, setEmail)} type="email" autoComplete="username" />
          </Field>
          <Field
            label="Password"
            htmlFor="auth-password"
            error={errors.password}
            errorId="auth-password-error"
            hint={mode === "register" ? `At least ${MIN_PASSWORD} characters.` : undefined}
          >
            <Input
              {...fieldProps("password", password, setPassword)}
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </Field>
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            aria-busy={submitting}
            disabled={submitting}
          >
            {submitting ? text.submitting : text.submit}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-fg-muted">
          {text.switchText}{" "}
          <button
            type="button"
            onClick={switchMode}
            disabled={submitting}
            className="cursor-pointer font-medium text-primary-soft-fg hover:underline"
          >
            {text.switchLabel}
          </button>
        </p>
      </div>
    </main>
  );
}
