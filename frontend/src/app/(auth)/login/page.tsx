"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Eye, EyeOff } from "lucide-react";

import AuthForm from "@/components/auth/auth-form";
import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

const labelClass = "mb-1.5 block text-xs font-medium text-white";

function getDashboardPath(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/dashboard/admin";
    case "LANDLORD":
      return "/dashboard/landlord";
    case "AGENT":
      return "/dashboard/agent";
    case "USER":
      return "/dashboard/user";
    default:
      return "/";
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { login, isLoading: authLoading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const user = await login(normalizedEmail, password);

      const redirect = searchParams.get("redirect");

      // Only allow safe internal redirects.
      if (redirect?.startsWith("/") && !redirect.startsWith("//")) {
        router.replace(redirect);
      } else if (user.status === "ACTIVE") {
        router.replace(getDashboardPath(user.role));
      } else {
        router.replace("/dashboard");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please check your details and try again."
      );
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
              Don&apos;t have an account?
            </span>
            <Link
              href="/register"
              className="rounded-[4px] bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#3B82F6]"
            >
              Sign up
            </Link>
          </div>
        </div>

        {/* Form area */}
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-6">
          <h1 className="text-center text-2xl font-bold tracking-tight">
            Welcome Back
          </h1>

          <p className="mt-2 text-center text-sm text-[#A1A1AA]">
            Sign in to your account to continue.
          </p>

          <div className="mt-8">
            <AuthForm
              buttonText="Sign in"
              onSubmit={handleLogin}
              isSubmitting={isSubmitting || authLoading}
              errorMessage={errorMessage}
            >
              {/* Email */}
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                />
              </div>

              {/* Password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-xs font-medium text-white"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#60A5FA] transition hover:text-white"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={`${inputClass} pr-10`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#71717A] transition hover:text-[#60A5FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </AuthForm>
          </div>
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-black">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}