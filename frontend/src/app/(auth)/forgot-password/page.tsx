"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Building2, Mail, ShieldCheck } from "lucide-react";

import AuthForm from "@/components/auth/auth-form";
import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";
import { ApiError } from "@/lib/api";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

const labelClass = "mb-1.5 block text-xs font-medium text-white";

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await forgotPassword(normalizedEmail);
      setSuccessMessage(response.message);
      setEmail("");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to process your request. Please try again.");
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
            <Mail size={22} strokeWidth={1.8} />
          </div>

          <div className="text-center text-[11px] font-bold tracking-[0.15em] text-[#60A5FA]">
            ACCOUNT RECOVERY
          </div>

          <h1 className="mt-2 text-center text-2xl font-bold tracking-tight">
            Forgot Your Password<span className="text-[#3B82F6]">?</span>
          </h1>

          <p className="mt-2 text-center text-sm leading-6 text-[#A1A1AA]">
            Enter the email address linked to your RentMe Osun account and
            we&apos;ll send you a secure password reset link.
          </p>

          <div className="mt-8">
            <AuthForm
              buttonText="Send password reset link"
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              successMessage={successMessage}
            >
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email address
                </label>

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
              </div>
            </AuthForm>
          </div>

          <div className="mt-6 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-[#3B82F6]"
              />

              <p className="text-xs leading-5 text-[#A1A1AA]">
                For your security, we will only send a reset link if an
                eligible account exists for this email address.
              </p>
            </div>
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