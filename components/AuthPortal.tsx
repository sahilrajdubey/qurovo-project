"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronsRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type AuthMode = "login" | "signup";

interface AuthPortalProps {
  initialNotice?: string | null;
}

interface FieldErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export default function AuthPortal({ initialNotice = null }: AuthPortalProps) {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(initialNotice);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  useEffect(() => {
    if (!forgotModalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setForgotModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [forgotModalOpen]);

  function switchMode(nextMode: AuthMode) {
    if (isSubmitting || mode === nextMode) return;
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  function validateClient(): boolean {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (mode === "signup") {
      if (password.length < 8) {
        errors.password = "Password must be at least 8 characters long.";
      } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        errors.password = "Password must include at least one letter and one number.";
      }
    }

    if (mode === "signup") {
      if (!confirmPassword) {
        errors.confirmPassword = "Please confirm your password.";
      } else if (confirmPassword !== password) {
        errors.confirmPassword = "Passwords do not match.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!validateClient()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email: email.trim(), password }
          : { email: email.trim(), password, confirmPassword };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        fieldErrors?: FieldErrors;
      } | null;

      if (!response.ok) {
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setErrorMessage(
          data?.error ??
            (mode === "login"
              ? "Invalid email address or password."
              : "Unable to create your account. Please check your details."),
        );
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage(
        mode === "login"
          ? "Signed in successfully. Redirecting to your dashboard..."
          : "Account created successfully. Redirecting to your dashboard...",
      );
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Network error while communicating with the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#fdfdfe] flex flex-col md:flex-row">
      {/* Left Hero Panel */}
      <section
        aria-label="ABC Healthcare AI Platform Overview"
        className="relative w-full md:w-[54%] lg:w-[55%] min-h-[340px] sm:min-h-[380px] md:min-h-screen bg-[#0b1830] overflow-hidden flex flex-col justify-start"
      >
        {/* Healthcare Composite Background Image */}
        <Image
          src="/images/healthcare-hero.jpg"
          alt="Modern illuminated hospital at twilight with a medical professional"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 55vw"
          className="object-cover object-bottom select-none"
        />

        {/* Top & Left Navy Gradient Scrim for Crisp Typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,22,44,0.82)_0%,rgba(11,22,44,0.42)_42%,rgba(11,22,44,0.12)_72%,rgba(11,22,44,0.28)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(13,26,54,0.65)_0%,transparent_58%)]"
        />

        {/* Left Overlay Text Content */}
        <div className="relative z-10 px-7 py-8 sm:px-12 sm:py-12 lg:px-16 lg:py-14">
          <div className="text-[26px] sm:text-[28px] font-bold tracking-tight text-white leading-none">
            ABC
          </div>

          {/* Small Purple Accent Line */}
          <div
            aria-hidden="true"
            className="mt-6 sm:mt-7 h-[3.5px] w-12 rounded-full bg-[#6d3df5]"
          />

          <h1 className="mt-6 text-[30px] sm:text-[36px] lg:text-[42px] font-bold leading-[1.15] tracking-[-0.02em] text-white max-w-[430px]">
            Build the future of healthcare{" "}
            <span className="text-[#7252ff]">with AI.</span>
          </h1>

          <p className="mt-4 text-[14px] sm:text-[15.5px] leading-[1.6] text-slate-200/85 max-w-[340px]">
            Smart, accessible, and personalized healthcare for everyone.
          </p>
        </div>
      </section>

      {/* Right Authentication Panel */}
      <section
        aria-label="Authentication"
        className="w-full md:w-[46%] lg:w-[45%] md:min-h-screen bg-[#fdfdfe] px-6 py-10 sm:px-12 sm:py-12 lg:px-16 lg:py-14 flex flex-col justify-center"
      >
        <div className="w-full max-w-[420px] mx-auto">
            <header>
              <h2 className="text-[26px] sm:text-[29px] font-bold tracking-[-0.02em] text-[#0f172a] leading-tight">
                Welcome to ABC
              </h2>
              <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-[#64748b]">
                Sign in to your account or create a new one.
              </p>
            </header>

            {/* Login / Signup Segmented Switch */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mt-6 grid grid-cols-2 rounded-[11px] bg-[#f3f4f7] p-1 border border-[#e7e9f0]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                disabled={isSubmitting}
                onClick={() => switchMode("login")}
                className={`h-[40px] rounded-[8px] text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed ${
                  mode === "login"
                    ? "bg-[#0e172a] text-white shadow-sm"
                    : "text-[#334155] hover:text-[#0f172a]"
                }`}
              >
                <User className="w-4 h-4" strokeWidth={1.85} />
                <span>Login</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                disabled={isSubmitting}
                onClick={() => switchMode("signup")}
                className={`h-[40px] rounded-[8px] text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed ${
                  mode === "signup"
                    ? "bg-[#0e172a] text-white shadow-sm"
                    : "text-[#334155] hover:text-[#0f172a]"
                }`}
              >
                <UserPlus className="w-4 h-4" strokeWidth={1.85} />
                <span>Signup</span>
              </button>
            </div>

            {/* Feedback Alerts */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && !errorMessage && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {/* Email Address Field */}
              <div>
                <label
                  htmlFor="auth-email"
                  className="flex items-center gap-2 text-[13px] font-semibold text-[#0f172a] mb-2"
                >
                  <Mail className="w-[15px] h-[15px] text-[#1e293b]" strokeWidth={1.9} />
                  <span>Email Address</span>
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={email}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  className={`h-[44px] w-full rounded-[9px] border bg-[#f8fafc] px-3.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] transition-all focus:bg-white focus:outline-none focus:ring-3 disabled:opacity-60 disabled:cursor-not-allowed ${
                    fieldErrors.email
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                      : "border-[#e2e8f0] focus:border-[#6338f5] focus:ring-[#6338f5]/15"
                  }`}
                />
                {fieldErrors.email && (
                  <p id="email-error" className="mt-1.5 text-[12px] text-red-600">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="auth-password"
                    className="flex items-center gap-2 text-[13px] font-semibold text-[#0f172a]"
                  >
                    <Lock className="w-[15px] h-[15px] text-[#1e293b]" strokeWidth={1.9} />
                    <span>Password</span>
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setForgotModalOpen(true)}
                      className="text-[12.5px] font-semibold text-[#5b2ee5] hover:text-[#481fc7] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder="Enter your password"
                    value={password}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? "password-error" : undefined}
                    className={`h-[44px] w-full rounded-[9px] border bg-[#f8fafc] pl-3.5 pr-10 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] transition-all focus:bg-white focus:outline-none focus:ring-3 disabled:opacity-60 disabled:cursor-not-allowed ${
                      fieldErrors.password
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                        : "border-[#e2e8f0] focus:border-[#6338f5] focus:ring-[#6338f5]/15"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={isSubmitting}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#64748b] hover:text-[#0f172a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6338f5] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="w-[17px] h-[17px]" strokeWidth={1.8} />
                    ) : (
                      <EyeOff className="w-[17px] h-[17px]" strokeWidth={1.8} />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="password-error" className="mt-1.5 text-[12px] text-red-600">
                    {fieldErrors.password}
                  </p>
                )}
                {mode === "signup" && !fieldErrors.password && (
                  <p className="mt-1.5 text-[11.5px] text-[#64748b]">
                    Use at least 8 characters with at least one letter and one number.
                  </p>
                )}
              </div>

              {/* Confirm Password Field (Signup Only) */}
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="flex items-center gap-2 text-[13px] font-semibold text-[#0f172a] mb-2"
                  >
                    <Lock className="w-[15px] h-[15px] text-[#1e293b]" strokeWidth={1.9} />
                    <span>Confirm Password</span>
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      disabled={isSubmitting}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      aria-describedby={
                        fieldErrors.confirmPassword ? "confirm-password-error" : undefined
                      }
                      className={`h-[44px] w-full rounded-[9px] border bg-[#f8fafc] pl-3.5 pr-10 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] transition-all focus:bg-white focus:outline-none focus:ring-3 disabled:opacity-60 disabled:cursor-not-allowed ${
                        fieldErrors.confirmPassword
                          ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                          : "border-[#e2e8f0] focus:border-[#6338f5] focus:ring-[#6338f5]/15"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                      }
                      disabled={isSubmitting}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#64748b] hover:text-[#0f172a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6338f5] transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <Eye className="w-[17px] h-[17px]" strokeWidth={1.8} />
                      ) : (
                        <EyeOff className="w-[17px] h-[17px]" strokeWidth={1.8} />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p id="confirm-password-error" className="mt-1.5 text-[12px] text-red-600">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              {/* Primary Purple Gradient Action Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 h-[46px] w-full rounded-[9px] bg-gradient-to-r from-[#6c38f5] via-[#622fe8] to-[#5222d0] hover:from-[#5f2de8] hover:via-[#5625db] hover:to-[#471bbf] active:scale-[0.995] text-[14.5px] font-semibold text-white shadow-[0_6px_18px_-4px_rgba(91,46,229,0.52)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-3 focus-visible:ring-[#6338f5]/40"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{mode === "login" ? "Signing in..." : "Creating account..."}</span>
                  </>
                ) : (
                  <>
                    <ChevronsRight className="w-[17px] h-[17px]" strokeWidth={2.2} />
                    <span>{mode === "login" ? "Login" : "Create Account"}</span>
                  </>
                )}
              </button>
            </form>

            {/* Bottom Mode Switch */}
            <div className="mt-7 text-center text-[13px] text-[#334155]">
              {mode === "login" ? (
                <>
                  <span>Don&apos;t have an account?</span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => switchMode("signup")}
                    className="ml-1.5 inline-flex items-center gap-1 font-semibold text-[#5b2ee5] hover:text-[#481fc7] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>Create an account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => switchMode("login")}
                    className="ml-1.5 inline-flex items-center gap-1 font-semibold text-[#5b2ee5] hover:text-[#481fc7] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>Sign in to your account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

      {/* Honest Forgot Password Dialog */}
      {forgotModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-4"
          onClick={() => setForgotModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#622fe8]/10 text-[#5b2ee5] flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="forgot-password-title"
                    className="text-[17px] font-bold text-[#0f172a]"
                  >
                    Password Recovery Unavailable
                  </h3>
                  <p className="text-[12.5px] text-[#64748b]">
                    Local JSON storage mode
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                aria-label="Close password recovery information"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-[#334155]">
              <p>
                Automated password reset emails are not supported because this application
                stores accounts locally in{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[12px] font-mono text-slate-800">
                  data/users.json
                </code>{" "}
                without an external email service.
              </p>
              <p className="text-[#475569]">
                If you forgot your password, you can create a new account with another email
                address, or ask an authenticated user to remove the old account from the
                User Management dashboard so you can register that email again.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="h-[40px] px-4 rounded-lg border border-slate-200 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Back to Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotModalOpen(false);
                  switchMode("signup");
                }}
                className="h-[40px] px-4 rounded-lg bg-gradient-to-r from-[#6c38f5] to-[#5222d0] text-[13.5px] font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
              >
                Create New Account
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
