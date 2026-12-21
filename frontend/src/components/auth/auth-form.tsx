
"use client";

import {
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

interface AuthFormProps {
  children: ReactNode;
  buttonText: string;
  className?: string;
  isSubmitting?: boolean;
  errorMessage?: string;
  successMessage?: string;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
}

export default function AuthForm({
  children,
  buttonText,
  className = "space-y-5",
  isSubmitting = false,
  errorMessage,
  successMessage,
  onSubmit,
}: AuthFormProps) {
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (onSubmit) {
      await onSubmit(event);
      return;
    }

    // Temporary fallback for forms not connected yet.
    setMessage(
      "This form has not been connected to the authentication service yet."
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={className}
      aria-busy={isSubmitting}
    >
      {children}

      {(errorMessage || successMessage || message) && (
        <div
          role={errorMessage ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-3.5 ${
            errorMessage
              ? "border-red-500/25 bg-red-500/10"
              : "border-[#3B82F6]/25 bg-[#2563EB]/10"
          }`}
        >
          <CheckCircle2
            size={18}
            className={`mt-0.5 shrink-0 ${
              errorMessage ? "text-red-400" : "text-[#60A5FA]"
            }`}
          />

          <p
            className={`text-xs leading-5 ${
              errorMessage ? "text-red-300" : "text-[#BFDBFE]"
            }`}
          >
            {errorMessage || successMessage || message}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting && <Loader2 size={17} className="animate-spin" />}
        {isSubmitting ? "Please wait..." : buttonText}
      </button>
    </form>
  );
}
