"use client";

import Link from "next/link";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Loader2,
  Mail,
  MailCheck,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";
import { ApiError } from "@/lib/api";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const { verifyEmail, resendVerification, user } = useAuth();

  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<
    "idle" | "verifying" | "success" | "error"
  >(token ? "verifying" : "idle");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  useEffect(() => {
    if (!token) return;

    let active = true;

    async function runVerification() {
      try {
        const response = await verifyEmail(token);

        if (active) {
          setStatus("success");
          setMessage(response.message);
        }
      } catch (error) {
        if (active) {
          setStatus("error");
          setMessage(
            error instanceof ApiError
              ? error.message
              : "Unable to verify your email. Please try again."
          );
        }
      }
    }

    void runVerification();

    return () => {
      active = false;
    };
  }, [token, verifyEmail]);

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResendError("");
    setResendMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setResendError("Please enter a valid email address.");
      return;
    }

    setIsResending(true);

    try {
      const response = await resendVerification(normalizedEmail);
      setResendMessage(response.message);
    } catch (error) {
      if (error instanceof ApiError) {
        setResendError(error.message);
      } else {
        setResendError(
          "Unable to resend the verification email. Please try again."
        );
      }
    } finally {
      setIsResending(false);
    }
  }

  return (
    <main className="fixed inset-0 z-50 flex h-[100dvh] w-[100vw] overflow-hidden bg-[#0A0A0A] text-white">
      {/* LEFT: content panel */}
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
              Already verified?
            </span>
            <Link
              href="/login"
              className="rounded-[4px] bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#3B82F6]"
            >
              Login
            </Link>
          </div>
        </div>

        {/* Content area */}
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-6 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2563EB]/30 bg-[#2563EB]/10 shadow-xl shadow-[#2563EB]/10">
            {status === "verifying" ? (
              <Loader2 size={30} className="animate-spin text-[#60A5FA]" />
            ) : (
              <MailCheck
                size={30}
                className="text-[#60A5FA]"
                strokeWidth={1.6}
              />
            )}
          </div>

          <div className="text-[11px] font-bold tracking-[0.18em] text-[#60A5FA]">
            ACCOUNT VERIFICATION
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            {status === "success"
              ? "Email Verified"
              : status === "error"
                ? "Verification Failed"
                : "Verify Your Email"}
            <span className="text-[#3B82F6]">.</span>
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#A1A1AA]">
            {status === "verifying"
              ? "We are verifying your email address. Please wait..."
              : status === "success"
                ? message || "Your email address has been verified successfully."
                : status === "error"
                  ? message ||
                    "This verification link is invalid or has expired."
                  : "Check your inbox for a verification link, or request a new one below."}
          </p>

          {status === "success" && (
            <Link
              href="/dashboard/user"
              className="mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#3B82F6]"
            >
              Continue to dashboard
            </Link>
          )}

          {(status === "idle" || status === "error") && (
            <div className="mt-7 rounded-xl border border-[#262626] bg-[#0F0F10] p-4 text-left">
              <h2 className="text-sm font-semibold text-white">
                Resend verification email
              </h2>
              <p className="mt-1.5 text-xs leading-5 text-[#A1A1AA]">
                Enter the email address associated with your account.
              </p>

              <form onSubmit={handleResend} className="mt-4 space-y-3">
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={inputClass}
                  />
                </div>

                {resendError && (
                  <p className="text-xs text-red-400">{resendError}</p>
                )}

                {resendMessage && (
                  <p className="text-xs text-[#60A5FA]">{resendMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={isResending}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isResending && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {isResending ? "Sending..." : "Resend verification email"}
                </button>
              </form>
            </div>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5 text-left">
            <ShieldCheck size={18} className="shrink-0 text-[#3B82F6]" />
            <p className="text-xs leading-5 text-[#A1A1AA]">
              Never share your account verification links or security codes
              with anyone.
            </p>
          </div>

          <Link
            href="/login"
            className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] border border-[#262626] px-5 text-sm font-medium text-[#E4E4E7] transition hover:border-[#3B82F6]/50 hover:bg-[#2563EB]/5 hover:text-white"
          >
            <ArrowLeft size={16} />
            Return to sign in
          </Link>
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

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <p className="mt-4 text-sm text-zinc-400">
              Loading verification...
            </p>
          </div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}