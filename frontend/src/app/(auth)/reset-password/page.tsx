"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import AuthForm from "@/components/auth/auth-form";
import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";
import { ApiError } from "@/lib/api";
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

const labelClass = "mb-1.5 block text-xs font-medium text-white";

const toggleClass =
  "absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#71717A] transition hover:text-[#60A5FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60";

function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!token) {
      setErrorMessage(
        "This password reset link is missing its security token. Please request a new link."
      );
      return;
    }

    if (!isValidPassword(password)) {
      setErrorMessage(
        "Use at least 8 characters with uppercase, lowercase, a number, and a special character."
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await resetPassword(token, password);
      setSuccessMessage(response.message);
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to reset your password. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="fixed inset-0 z-50 flex h-[100dvh] w-[100vw] overflow-hidden bg-[#0A0A0A] text-white">
      {/* LEFT: form panel */}
      <section className="flex h-full w-full flex-col overflow-y-auto bg-[#0A0A0A] px-6 py-6 sm:px-10 lg:w-1/2">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white shadow-lg shadow-[#2563EB]/25">
              <Building2 size={18} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              RentMe <span className="text-[#60A5FA]">Osun</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-white sm:inline">
              Remember your password?
            </span>
            <Link
              href="/login"
              className="rounded-[4px] bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#3B82F6]"
            >
              Login
            </Link>
          </div>
        </div>

        {/* Form area */}
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-6">
          <Link
            href="/login"
            className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm text-[#A1A1AA] transition hover:text-[#60A5FA]"
          >
            <ArrowLeft size={16} />
            Back to login
          </Link>

          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/10 text-[#60A5FA]">
            <LockKeyhole size={22} strokeWidth={1.8} />
          </div>

          <p className="text-center text-[11px] font-bold tracking-[0.15em] text-[#60A5FA]">
            ACCOUNT SECURITY
          </p>

          <h1 className="mt-2 text-center text-2xl font-bold tracking-tight">
            Create A New Password<span className="text-[#3B82F6]">.</span>
          </h1>

          <p className="mt-2 text-center text-sm leading-6 text-[#A1A1AA]">
            Choose a strong password to secure your RentMe Osun account.
          </p>

          <div className="mt-8">
            <AuthForm
              buttonText="Update password"
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              successMessage={successMessage}
            >
              <div>
                <label htmlFor="password" className={labelClass}>
                  New password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter your new password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className={toggleClass}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <p className="mt-1.5 text-xs text-[#71717A]">
                  Use at least 8 characters with uppercase, lowercase, a
                  number, and a special character.
                </p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm new password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]"
                  />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter your new password again"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showConfirmPassword}
                    className={toggleClass}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>

                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1.5 text-xs text-red-400">
                    Your passwords do not match.
                  </p>
                )}
              </div>
            </AuthForm>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#71717A]">
            <ShieldCheck size={15} className="text-[#3B82F6]" />
            Choose a password you haven&apos;t used before.
          </div>

          <p className="mt-6 text-center text-sm text-[#A1A1AA]">
            Remember your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#60A5FA] transition hover:text-white"
            >
              Sign in
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-[#A1A1AA]">
          Copyright © <CopyrightYear /> RentMe Osun. All Rights
          Reserved.
        </p>
      </section>

      {/* RIGHT: image panel (hidden on small screens) */}
      <aside
        className="relative hidden h-full w-1/2 bg-cover bg-center lg:block"
        style={{ backgroundImage: `url(${HERO_IMAGE})` }}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />
      </aside>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <p className="mt-4 text-sm text-zinc-400">
              Loading password reset...
            </p>
          </div>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}