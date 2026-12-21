"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, Home, KeyRound, UserRound } from "lucide-react";

import AuthForm from "@/components/auth/auth-form";
import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";
import { ApiError } from "@/lib/api";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

const labelClass = "mb-1.5 block text-xs font-medium text-white";

function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const phone = String(formData.get("phone") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const terms = formData.get("terms") === "on";

    const errors: Record<string, string> = {};

    if (fullName.length < 2) {
      errors.fullName = "Please enter your full name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email address.";
    }

    if (phone.length < 7) {
      errors.phone = "Please enter a valid phone number.";
    }

    if (!isValidPassword(password)) {
      errors.password =
        "Use at least 8 characters with uppercase, lowercase, a number, and a special character.";
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (!terms) {
      errors.terms = "You must accept the terms and privacy policy.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      await registerUser({
        fullName,
        email,
        phone,
        password,
      });

      router.replace("/verify-email");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          "We couldn't create your account. Please check your connection and try again."
        );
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
              Already Registered?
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
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center py-6">
          <h1 className="text-center text-2xl font-bold tracking-tight">
            Create An Account
          </h1>

          {/* Account type selector */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-[4px] border border-[#2563EB]/60 bg-[#2563EB]/10 px-3 py-2 text-center">
              <Home size={16} className="mx-auto text-[#60A5FA]" />
              <p className="mt-1 text-xs font-semibold text-white">
                House Seeker
              </p>
              <p className="text-[10px] text-[#71717A]">Current</p>
            </div>

            <Link
              href="/register/landlord"
              className="group rounded-[4px] border border-[#262626] px-3 py-2 text-center transition hover:border-[#2563EB] hover:bg-[#2563EB]/10"
            >
              <KeyRound
                size={16}
                className="mx-auto text-[#71717A] transition group-hover:text-[#60A5FA]"
              />
              <p className="mt-1 text-xs font-semibold text-white">Landlord</p>
              <p className="text-[10px] text-[#71717A]">Apply</p>
            </Link>

            <Link
              href="/register/agent"
              className="group rounded-[4px] border border-[#262626] px-3 py-2 text-center transition hover:border-[#2563EB] hover:bg-[#2563EB]/10"
            >
              <UserRound
                size={16}
                className="mx-auto text-[#71717A] transition group-hover:text-[#60A5FA]"
              />
              <p className="mt-1 text-xs font-semibold text-white">Agent</p>
              <p className="text-[10px] text-[#71717A]">Apply</p>
            </Link>
          </div>

          <div className="mt-6">
            <AuthForm
              buttonText="Register"
              className="space-y-4"
              onSubmit={handleRegister}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
            >
              <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Full name"
                    required
                    minLength={2}
                    className={inputClass}
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Phone number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+234 800 000 0000"
                    required
                    className={inputClass}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="email" className={labelClass}>
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    className={inputClass}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className={labelClass}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Password"
                      required
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#71717A] transition hover:text-[#60A5FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className={labelClass}>
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Confirm password"
                      required
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showConfirmPassword}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#71717A] transition hover:text-[#60A5FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2 text-xs text-white">
                <input
                  type="checkbox"
                  name="terms"
                  required
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#2563EB]"
                />
                <span>
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    className="font-medium text-[#60A5FA] transition hover:text-white"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-medium text-[#60A5FA] transition hover:text-white"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {fieldErrors.terms && (
                <p className="text-xs text-red-400">{fieldErrors.terms}</p>
              )}
            </AuthForm>
          </div>
        </div>

        <p className="text-center text-xs text-white/80">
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