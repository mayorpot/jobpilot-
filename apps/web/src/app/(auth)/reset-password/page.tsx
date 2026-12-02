
"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") || "");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError(
        "This password reset link is missing its token. Request a new link."
      );
      return;
    }

    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await apiRequest<{ message?: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          password,
        }),
      });

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't reset your password. The link may have expired."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D19] px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.19),transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(148,163,184,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.35)_1px,transparent_1px)] [background-size:48px_48px]" />

      <section className="relative w-full max-w-md">
        <Link
          href="/"
          className="mb-9 inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
            J
          </span>
          JobPilot
        </Link>

        <div className="rounded-3xl border border-white/10 bg-[#101827]/90 p-7 shadow-2xl shadow-black/30 sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-300">
            {success ? (
              <CheckCircle2 size={23} />
            ) : (
              <LockKeyhole size={22} />
            )}
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
            Account security
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            {success ? "Password updated" : "Create a new password"}
          </h1>

          {success ? (
            <>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Your password has been updated. You can now sign in using
                your new password.
              </p>

              <div className="mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 shrink-0 text-emerald-400"
                    size={20}
                  />
                  <p className="text-sm leading-6 text-slate-300">
                    Your password reset request was completed successfully.
                  </p>
                </div>
              </div>

              <Link
                href="/login"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Continue to sign in
                <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Choose a new password for your JobPilot account. Use at least
                8 characters.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    New password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-white/10 bg-[#080D19] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Confirm new password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Enter your new password again"
                    className="w-full rounded-xl border border-white/10 bg-[#080D19] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !token}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Updating password..." : "Reset password"}
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>

              {!token && (
                <p className="mt-4 text-sm text-amber-300">
                  No reset token was found in this link. Request a new reset
                  email to continue.
                </p>
              )}
            </>
          )}

          <div className="mt-7 flex items-center gap-2 border-t border-white/10 pt-6 text-xs leading-5 text-slate-500">
            <ShieldCheck size={16} className="shrink-0 text-blue-400" />
            Password reset links will be time-limited and single-use once the
            backend is connected.
          </div>

          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
