"use client";

import {
  Children,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";

export interface WizardStepMeta {
  title: string;
  description?: string;
}

interface WizardFormProps {
  steps: WizardStepMeta[];
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  isSubmitting?: boolean;
  errorMessage?: string;
  validateStep?: (stepIndex: number, formData: FormData) => boolean;
  submitLabel?: string;
}

export default function WizardForm({
  steps,
  children,
  onSubmit,
  isSubmitting = false,
  errorMessage,
  validateStep,
  submitLabel = "Submit application",
}: WizardFormProps) {
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // One child per step. All steps stay mounted (hidden) so FormData keeps
  // every field value for the final submit.
  const stepContents = Children.toArray(children);

  const isLast = step === steps.length - 1;
  const current = steps[step];
  const progress = Math.round(((step + 1) / steps.length) * 100);

  function scrollToCard() {
    cardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function goNext() {
    const form = formRef.current;
    if (!form) return;

    if (validateStep && !validateStep(step, new FormData(form))) {
      return;
    }

    setStep((currentStep) =>
      Math.min(currentStep + 1, steps.length - 1)
    );
    scrollToCard();
  }

  function goBack() {
    setStep((currentStep) => Math.max(currentStep - 1, 0));
    scrollToCard();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!isLast) {
      event.preventDefault();
      goNext();
      return;
    }

    onSubmit(event);
  }

  return (
    <div ref={cardRef} className="scroll-mt-8">
      {/* Step indicator */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Step {step + 1} of {steps.length}
          </p>
          <p className="text-xs font-medium text-[#60A5FA]">{progress}%</p>
        </div>

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Desktop step pills */}
        <ol className="mt-4 hidden items-center md:flex">
          {steps.map((wizardStep, index) => {
            const completed = index < step;
            const active = index === step;

            return (
              <li
                key={wizardStep.title}
                className={`flex items-center ${
                  index < steps.length - 1 ? "flex-1" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (index < step) {
                      setStep(index);
                      scrollToCard();
                    }
                  }}
                  disabled={index > step}
                  className="group flex items-center gap-2.5"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition-all duration-300 ${
                      completed
                        ? "border-[#2563EB] bg-[#2563EB] text-white"
                        : active
                          ? "border-[#3B82F6] bg-[#2563EB]/15 text-[#60A5FA] ring-4 ring-[#2563EB]/10"
                          : "border-white/10 bg-white/[0.03] text-zinc-600"
                    }`}
                  >
                    {completed ? <Check size={13} /> : index + 1}
                  </span>

                  <span
                    className={`hidden text-[13px] font-medium transition-colors lg:block ${
                      active
                        ? "text-white"
                        : completed
                          ? "text-zinc-400 group-hover:text-zinc-200"
                          : "text-zinc-600"
                    }`}
                  >
                    {wizardStep.title}
                  </span>
                </button>

                {index < steps.length - 1 && (
                  <div className="relative mx-3 h-px flex-1 bg-white/10">
                    <div
                      className={`absolute inset-y-0 left-0 bg-[#2563EB] transition-all duration-500 ${
                        completed ? "w-full" : "w-0"
                      }`}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Mobile current step label */}
        <div className="mt-3 md:hidden">
          <p className="text-sm font-semibold text-white">
            {current?.title}
          </p>
          {current?.description && (
            <p className="mt-0.5 text-xs text-zinc-500">
              {current.description}
            </p>
          )}
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="space-y-5"
      >
        {steps.map((wizardStep, index) => (
          <div key={wizardStep.title} hidden={index !== step}>
            <div className="hidden md:block">
              <h2 className="text-lg font-semibold text-white">
                {wizardStep.title}
              </h2>
              {wizardStep.description && (
                <p className="mt-1 text-sm text-zinc-500">
                  {wizardStep.description}
                </p>
              )}
            </div>

            <div className="mt-3 space-y-3.5 md:mt-4">
              {stepContents[index]}
            </div>
          </div>
        ))}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/10 p-3.5"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-red-400"
            />
            <p className="text-xs leading-5 text-red-300">{errorMessage}</p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center gap-3 pt-1">
          {step > 0 && (
            <button
              type="button"
              onClick={goBack}
              disabled={isSubmitting}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 text-sm font-semibold text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          )}

          {isLast ? (
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 size={17} className="animate-spin" />
              )}
              {isSubmitting ? "Please wait..." : submitLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30 active:scale-[0.99]"
            >
              Continue
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
