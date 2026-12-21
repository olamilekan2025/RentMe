"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Building2, CheckCircle2 } from "lucide-react";

import FileField from "@/components/auth/file-field";
import PasswordInput from "@/components/auth/password-input";
import WizardForm, {
  type WizardStepMeta,
} from "@/components/auth/wizard-form";
import { useAuth } from "@/context/auth-context";
import CopyrightYear from "@/components/copyright-year";
import { ApiError } from "@/lib/api";
import {
  submitIdentityVerification,
  uploadVerificationDocument,
  type DocumentCategory,
} from "@/lib/verification";

// Put your hero photo at /public/images/register-hero.jpg (or change this path)
const HERO_IMAGE = "/image/rentme-osun.jpg";

const inputClass =
  "h-10 w-full rounded-[4px] border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/20";

const labelClass = "mb-1.5 block text-xs font-medium text-white";

const POLICY_VERSION = "1.0";

const locations = [
  "Osogbo",
  "Ile-Ife",
  "Ilesa",
  "Ede",
  "Iwo",
  "Ikirun",
  "Ejigbo",
  "Ikire",
  "Other",
];

const specializations = [
  "Residential Properties",
  "Commercial Properties",
  "Property Management",
  "Land Sales",
  "Property Investment",
  "Property Valuation",
  "Rent Collection",
  "Real Estate Consulting",
];

const idTypes = [
  { value: "NIN", label: "National Identification Number (NIN)" },
  { value: "BVN", label: "Bank Verification Number (BVN)" },
  { value: "PASSPORT", label: "International Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's Licence" },
  { value: "VOTERS_CARD", label: "Voter's Card" },
  { value: "OTHER_GOVERNMENT_ID", label: "Other Government-Issued ID" },
];

const agentDeclarations = [
  "I confirm that my identity and professional information are accurate.",
  "I will only advertise properties I am authorised to represent.",
  "I will not impersonate landlords, property owners, or other agents.",
  "I will not advertise fake or misleading property listings.",
  "I will not misrepresent rental prices, property conditions, or locations.",
  "I will disclose all applicable commissions and fees.",
  "I will not request suspicious payments or mislead house seekers.",
  "I accept investigation and possible suspension following substantiated fraud reports.",
];

// Field keys validated on each wizard step.
const stepFields: string[][] = [
  [
    "fullName",
    "email",
    "phone",
    "residentialAddress",
    "lga",
    "password",
    "confirmPassword",
  ],
  ["idType", "identityDocument"],
  [
    "operatingLocation",
    "yearsOfExperience",
    "specialization",
    "languages",
    "biography",
  ],
  ["declarations", "terms"],
];

const wizardSteps: WizardStepMeta[] = [
  {
    title: "Your details",
    description: "Your legal name, contact details and password.",
  },
  {
    title: "Identity",
    description: "Government-issued ID for identity verification.",
  },
  {
    title: "Professional",
    description: "Your agency and real estate experience.",
  },
  {
    title: "Declarations",
    description: "Review and accept the agent declarations.",
  },
];

function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

interface PendingUpload {
  file: File;
  category: DocumentCategory;
}

export default function AgentRegistrationPage() {
  const { submitAgentApplication, login } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [uploadWarning, setUploadWarning] = useState("");
  const [acceptedDeclarations, setAcceptedDeclarations] = useState<
    Record<number, boolean>
  >({});

  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [agencyDocument, setAgencyDocument] = useState<File | null>(null);
  const [referenceDocument, setReferenceDocument] = useState<File | null>(null);

  function toggleDeclaration(index: number) {
    setAcceptedDeclarations((current) => ({
      ...current,
      [index]: !current[index],
    }));
  }

  async function uploadPendingFiles(
    pending: PendingUpload[]
  ): Promise<{ uploaded: number; failed: number }> {
    let uploaded = 0;
    let failed = 0;

    for (const item of pending) {
      try {
        await uploadVerificationDocument(item.file, item.category, "AGENT");
        uploaded += 1;
      } catch {
        failed += 1;
      }
    }

    return { uploaded, failed };
  }

  function collectErrors(formData: FormData) {
    const value = (key: string) => String(formData.get(key) || "").trim();

    const fullName = value("fullName");
    const email = value("email").toLowerCase();
    const phone = value("phone");
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const idType = value("idType");
    const residentialAddress = value("residentialAddress");
    const operatingLocation = value("operatingLocation");
    const yearsOfExperience = Number(value("yearsOfExperience"));
    const specialization = value("specialization");
    const languages = value("languages")
      .split(",")
      .map((language) => language.trim())
      .filter(Boolean);
    const biography = value("biography");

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
    if (!residentialAddress) {
      errors.residentialAddress = "Please enter your residential address.";
    }
    if (!isValidPassword(password)) {
      errors.password =
        "Use at least 8 characters with uppercase, lowercase, a number, and a special character.";
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    if (!idType) {
      errors.idType = "Please select your ID type.";
    }
    if (!identityDocument) {
      errors.identityDocument =
        "Please upload a photo of your identity document.";
    }
    if (!operatingLocation) {
      errors.operatingLocation = "Please select your operating location.";
    }
    if (
      !Number.isInteger(yearsOfExperience) ||
      yearsOfExperience < 0 ||
      yearsOfExperience > 80
    ) {
      errors.yearsOfExperience =
        "Please enter a valid number of years of experience.";
    }
    if (!specialization) {
      errors.specialization = "Please select your specialization.";
    }
    if (languages.length === 0) {
      errors.languages = "Please enter at least one language.";
    }
    if (biography.length < 30) {
      errors.biography =
        "Please provide a biography of at least 30 characters.";
    }

    const allDeclarationsAccepted = agentDeclarations.every(
      (_, index) => acceptedDeclarations[index]
    );

    if (!allDeclarationsAccepted) {
      errors.declarations = "Please accept all declarations to continue.";
    }

    const terms = formData.get("terms") === "on";
    if (!terms) {
      errors.terms = "You must accept the agent registration terms.";
    }

    return { errors };
  }

  function handleValidateStep(stepIndex: number, formData: FormData): boolean {
    const { errors } = collectErrors(formData);
    const keys = stepFields[stepIndex] ?? [];

    const stepErrors = Object.fromEntries(
      Object.entries(errors).filter(([key]) => keys.includes(key))
    );

    if (Object.keys(stepErrors).length > 0) {
      setFieldErrors(stepErrors);
      return false;
    }

    setFieldErrors((current) => {
      const next = { ...current };
      keys.forEach((key) => delete next[key]);
      return next;
    });
    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setFieldErrors({});
    setUploadWarning("");

    const formData = new FormData(event.currentTarget);
    const value = (key: string) => String(formData.get(key) || "").trim();

    const fullName = value("fullName");
    const email = value("email").toLowerCase();
    const phone = value("phone");
    const password = String(formData.get("password") || "");
    const idType = value("idType");
    const residentialAddress = value("residentialAddress");
    const lga = value("lga");
    const agencyName = value("agencyName");
    const operatingLocation = value("operatingLocation");
    const yearsOfExperience = Number(value("yearsOfExperience"));
    const specialization = value("specialization");
    const languages = value("languages")
      .split(",")
      .map((language) => language.trim())
      .filter(Boolean);
    const biography = value("biography");

    const { errors } = collectErrors(formData);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      await submitAgentApplication({
        fullName,
        email,
        phone: phone || undefined,
        password,
        residentialAddress,
        lga: lga || undefined,
        agencyName: agencyName || undefined,
        businessAddress: value("businessAddress") || undefined,
        businessPhone: value("businessPhone") || undefined,
        businessEmail: value("businessEmail") || undefined,
        agencyRegistration: value("agencyRegistration") || undefined,
        professionalAssociation: value("professionalAssociation") || undefined,
        operatingLocation,
        yearsOfExperience,
        specialization,
        languages,
        biography,
        idType,
        declarations: {
          items: agentDeclarations,
          policyVersion: POLICY_VERSION,
        },
      });

      // Sign in as the pending applicant so documents can be uploaded.
      await login(email, password);

      const pendingUploads: PendingUpload[] = [
        { file: identityDocument as File, category: "IDENTITY" },
      ];

      if (agencyDocument) {
        pendingUploads.push({
          file: agencyDocument,
          category: "AGENCY_AFFILIATION",
        });
      }
      if (referenceDocument) {
        pendingUploads.push({
          file: referenceDocument,
          category: "PROFESSIONAL_REFERENCE",
        });
      }

      const { failed } = await uploadPendingFiles(pendingUploads);

      try {
        await submitIdentityVerification(idType);
      } catch {
        // Non-fatal — the applicant can retry from the dashboard.
      }

      if (failed > 0) {
        setUploadWarning(
          `${failed} document(s) could not be uploaded. You can upload them later from your dashboard.`
        );
      }

      setSubmitted(true);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          "We couldn't submit your application. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-black px-4 py-6 text-white sm:px-6">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0A0A0A] p-6 text-center shadow-2xl shadow-black/50 sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#3B82F6]/20 bg-[#2563EB]/10">
            <CheckCircle2 className="h-8 w-8 text-[#60A5FA]" />
          </div>

          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            Application submitted
          </h1>

          <p className="mt-4 text-sm leading-7 text-zinc-400">
            Your agent application and verification documents have been
            received and are pending administrative review. You will be able
            to access agent features once your account has been approved.
          </p>

          {uploadWarning && (
            <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-5 text-amber-200">
              {uploadWarning}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/dashboard"
              className="flex h-11 items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              View application status
            </Link>

            <Link
              href="/"
              className="flex h-11 items-center justify-center rounded-xl border border-white/10 px-5 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
            >
              Return to homepage
            </Link>
          </div>
        </div>
      </main>
    );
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
        <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center py-6">
          <Link
            href="/agents"
            className="mb-4 inline-flex w-fit items-center gap-1.5 text-sm text-[#A1A1AA] transition hover:text-[#60A5FA]"
          >
            <ArrowLeft size={16} />
            Back to agent directory
          </Link>

          <h1 className="text-center text-2xl font-bold tracking-tight">
            Become An Agent
          </h1>

          <p className="mx-auto mt-2 max-w-[460px] text-center text-sm leading-6 text-[#A1A1AA]">
            Submit your agent application with identity and professional
            verification.
          </p>

          <div className="mt-6">
            <WizardForm
              steps={wizardSteps}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              validateStep={handleValidateStep}
            >
              <>
                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fullName" className={labelClass}>
                      Full legal name
                    </label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      required
                      className={inputClass}
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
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

                  <div>
                    <label htmlFor="residentialAddress" className={labelClass}>
                      Residential address
                    </label>
                    <input
                      id="residentialAddress"
                      name="residentialAddress"
                      type="text"
                      autoComplete="street-address"
                      placeholder="Street, area, landmark"
                      required
                      className={inputClass}
                    />
                    {fieldErrors.residentialAddress && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.residentialAddress}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lga" className={labelClass}>
                      Local Government Area
                    </label>
                    <input
                      id="lga"
                      name="lga"
                      type="text"
                      placeholder="e.g. Osogbo"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                  <PasswordInput
                    id="password"
                    name="password"
                    label="Password"
                    error={fieldErrors.password}
                  />
                  <PasswordInput
                    id="confirmPassword"
                    name="confirmPassword"
                    label="Confirm password"
                    placeholder="Re-enter your password"
                    error={fieldErrors.confirmPassword}
                  />
                </div>
              </>

              <>
                <div>
                  <label htmlFor="idType" className={labelClass}>
                    ID document type
                  </label>
                  <select
                    id="idType"
                    name="idType"
                    required
                    defaultValue=""
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select your ID type
                    </option>
                    {idTypes.map((idTypeOption) => (
                      <option
                        key={idTypeOption.value}
                        value={idTypeOption.value}
                      >
                        {idTypeOption.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.idType && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.idType}
                    </p>
                  )}
                </div>

                <FileField
                  id="identityDocument"
                  label="Identity document"
                  required
                  hint="Passport, driver's licence, NIN slip, voter's card or other government ID."
                  onFileSelected={setIdentityDocument}
                  error={fieldErrors.identityDocument}
                />
              </>

              <>
                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="agencyName" className={labelClass}>
                      Agency or business name
                    </label>
                    <input
                      id="agencyName"
                      name="agencyName"
                      type="text"
                      placeholder="Your agency name (if applicable)"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="businessEmail" className={labelClass}>
                      Business email (optional)
                    </label>
                    <input
                      id="businessEmail"
                      name="businessEmail"
                      type="email"
                      placeholder="agency@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="businessPhone" className={labelClass}>
                      Business phone (optional)
                    </label>
                    <input
                      id="businessPhone"
                      name="businessPhone"
                      type="tel"
                      placeholder="+234 800 000 0000"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="businessAddress" className={labelClass}>
                      Business address (optional)
                    </label>
                    <input
                      id="businessAddress"
                      name="businessAddress"
                      type="text"
                      placeholder="Office address"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="agencyRegistration" className={labelClass}>
                      Agency registration (optional)
                    </label>
                    <input
                      id="agencyRegistration"
                      name="agencyRegistration"
                      type="text"
                      placeholder="CAC / trade licence number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="professionalAssociation"
                      className={labelClass}
                    >
                      Professional association (optional)
                    </label>
                    <input
                      id="professionalAssociation"
                      name="professionalAssociation"
                      type="text"
                      placeholder="e.g. Nigerian Institution of Estate Surveyors"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="operatingLocation" className={labelClass}>
                      Operating location
                    </label>
                    <select
                      id="operatingLocation"
                      name="operatingLocation"
                      required
                      defaultValue=""
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select your location
                      </option>
                      {locations.map((location) => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.operatingLocation && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.operatingLocation}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="yearsOfExperience" className={labelClass}>
                      Years of experience
                    </label>
                    <input
                      id="yearsOfExperience"
                      name="yearsOfExperience"
                      type="number"
                      min="0"
                      max="80"
                      required
                      placeholder="e.g. 5"
                      className={inputClass}
                    />
                    {fieldErrors.yearsOfExperience && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.yearsOfExperience}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="specialization" className={labelClass}>
                    Primary specialization
                  </label>
                  <select
                    id="specialization"
                    name="specialization"
                    required
                    defaultValue=""
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select your specialization
                    </option>
                    {specializations.map((specializationOption) => (
                      <option
                        key={specializationOption}
                        value={specializationOption}
                      >
                        {specializationOption}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.specialization && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.specialization}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="languages" className={labelClass}>
                    Languages spoken
                  </label>
                  <input
                    id="languages"
                    name="languages"
                    type="text"
                    required
                    placeholder="e.g. English, Yoruba"
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-zinc-500">
                    Separate languages with commas.
                  </p>
                  {fieldErrors.languages && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.languages}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="biography" className={labelClass}>
                    Professional biography
                  </label>
                  <textarea
                    id="biography"
                    name="biography"
                    required
                    minLength={30}
                    rows={5}
                    placeholder="Tell us about your experience, services and the areas you cover..."
                    className={`${inputClass} h-auto py-3 leading-6`}
                  />
                  {fieldErrors.biography && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.biography}
                    </p>
                  )}
                </div>

                <FileField
                  id="agencyDocument"
                  label="Evidence of agency affiliation (optional)"
                  hint="CAC certificate, trade licence, or agency ID card."
                  onFileSelected={setAgencyDocument}
                />

                <FileField
                  id="referenceDocument"
                  label="Professional reference (optional)"
                  hint="Reference letter or certificate from a previous employer or association."
                  onFileSelected={setReferenceDocument}
                />
              </>

              <>
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  {agentDeclarations.map((declaration, index) => (
                    <label
                      key={declaration}
                      className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[#A1A1AA]"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(acceptedDeclarations[index])}
                        onChange={() => toggleDeclaration(index)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#2563EB]"
                      />
                      <span>{declaration}</span>
                    </label>
                  ))}
                </div>

                {fieldErrors.declarations && (
                  <p className="text-xs text-red-400">
                    {fieldErrors.declarations}
                  </p>
                )}

                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[#A1A1AA]">
                  <input
                    type="checkbox"
                    name="terms"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#2563EB]"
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
              </>
            </WizardForm>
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