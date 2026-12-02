
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest<{ message?: string }>(
        "/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email: normalizedEmail }),
        }
      );

      setMessage(
        response.message ||
          "If an account exists for that email, password reset instructions will be sent."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't process your request. Please try again."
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
            <Mail size={22} />
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
            Account recovery
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Forgot your password?
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            Enter the email address associated with your JobPilot account.
            If an account exists, we&apos;ll send instructions to reset your
            password.
          </p>

          {message ? (
            <div className="mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 shrink-0 text-emerald-400"
                  size={20}
                />
                <div>
                  <p className="text-sm font-semibold text-emerald-300">
                    Request received
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-300">
                    {message}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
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
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Sending request..." : "Send reset instructions"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>
          )}

          <div className="mt-7 border-t border-white/10 pt-6">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to sign in
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          JobPilot helps you discover opportunities and manage your job search.
        </p>
      </section>
    </main>
  );
}
