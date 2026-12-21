"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Building2, CheckCircle2 } from "lucide-react";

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

const osunTowns = [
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

const idTypes = [
  { value: "NIN", label: "National Identification Number (NIN)" },
  { value: "BVN", label: "Bank Verification Number (BVN)" },
  { value: "PASSPORT", label: "International Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's Licence" },
  { value: "VOTERS_CARD", label: "Voter's Card" },
  { value: "OTHER_GOVERNMENT_ID", label: "Other Government-Issued ID" },
];

const ownershipTypes = [
  { value: "OWNER", label: "I own the property" },
  { value: "PROPERTY_MANAGER", label: "I manage the property for the owner" },
  {
    value: "COMPANY_REPRESENTATIVE",
    label: "I represent a property company",
  },
  { value: "OTHER", label: "Other arrangement" },
];

const propertyTypes = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
  "Room / Apartment",
  "Commercial Space",
  "Other",
];

const landlordDeclarations = [
  "I confirm that the information provided is accurate.",
  "I own the property or have legal authority to manage it.",
  "I have permission to advertise the property.",
  "I will not advertise properties without the owner's consent.",
  "I will not impersonate another property owner.",
  "I will provide accurate rental prices and property descriptions.",
  "I will not knowingly collect money for properties I cannot legitimately offer.",
  "I accept investigation and possible suspension if fraudulent activity is established.",
];

// Field keys validated on each wizard step.
const stepFields: string[][] = [
  [
    "fullName",
    "email",
    "phone",
    "residentialAddress",
    "state",
    "lga",
    "town",
    "password",
    "confirmPassword",
  ],
  ["idType", "identityDocument"],
  [
    "ownershipType",
    "ownerFullName",
    "ownerContact",
    "managementAgreement",
    "authorizationLetter",
    "companyName",
    "companyRegistration",
    "position",
    "companyDocument",
    "otherExplanation",
    "supportingDocument",
  ],
  [
    "propertyTitle",
    "propertyAddress",
    "propertyTown",
    "propertyLga",
    "bedrooms",
    "bathrooms",
    "propertyDeclaration",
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
    title: "Ownership",
    description: "Tell us how you are connected to the property.",
  },
  {
    title: "Property",
    description: "Optionally submit a property for verification.",
  },
  {
    title: "Declarations",
    description: "Review and accept the landlord declarations.",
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

export default function LandlordRegistrationPage() {
  const { submitLandlordApplication, login } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [uploadWarning, setUploadWarning] = useState("");

  const [ownershipType, setOwnershipType] = useState("");
  const [includeProperty, setIncludeProperty] = useState(false);
  const [acceptedDeclarations, setAcceptedDeclarations] = useState<
    Record<number, boolean>
  >({});

  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [ownershipDocument, setOwnershipDocument] = useState<File | null>(null);
  const [managementAgreement, setManagementAgreement] =
    useState<File | null>(null);
  const [authorizationLetter, setAuthorizationLetter] =
    useState<File | null>(null);
  const [companyDocument, setCompanyDocument] = useState<File | null>(null);
  const [supportingDocument, setSupportingDocument] =
    useState<File | null>(null);
  const [propertyPhotos, setPropertyPhotos] = useState<File[]>([]);

  function toggleDeclaration(index: number) {
    setAcceptedDeclarations((current) => ({
      ...current,
      [index]: !current[index],
    }));
  }

  function handlePropertyPhotoSelect(file: File | null) {
    if (!file) {
      return;
    }

    setPropertyPhotos((current) => {
      if (current.length >= 3) {
        return current;
      }

      return [...current, file];
    });
  }

  function removePropertyPhoto(index: number) {
    setPropertyPhotos((current) => current.filter((_, i) => i !== index));
  }

  async function uploadPendingFiles(
    pending: PendingUpload[]
  ): Promise<{ uploaded: number; failed: number }> {
    let uploaded = 0;
    let failed = 0;

    for (const item of pending) {
      try {
        await uploadVerificationDocument(item.file, item.category, "LANDLORD");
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
    const state = value("state");
    const town = value("town");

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
    if (!state) {
      errors.state = "Please enter your state.";
    }
    if (!town) {
      errors.town = "Please select your town.";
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
    if (!ownershipType) {
      errors.ownershipType = "Please select your relationship to the property.";
    }

    // Conditional ownership fields
    if (ownershipType === "PROPERTY_MANAGER") {
      if (!value("ownerFullName")) {
        errors.ownerFullName = "Please enter the property owner's full name.";
      }
      if (!managementAgreement) {
        errors.managementAgreement =
          "Please upload the property management agreement.";
      }
      if (!authorizationLetter) {
        errors.authorizationLetter =
          "Please upload a signed authorisation letter.";
      }
    }

    if (ownershipType === "COMPANY_REPRESENTATIVE") {
      if (!value("companyName")) {
        errors.companyName = "Please enter the company name.";
      }
      if (!companyDocument) {
        errors.companyDocument =
          "Please upload evidence of authority to represent the company.";
      }
    }

    if (ownershipType === "OTHER" && !value("otherExplanation")) {
      errors.otherExplanation =
        "Please explain your relationship to the property.";
    }

    // Initial property
    let initialProperty:
      | {
          title: string;
          address: string;
          town: string;
          lga?: string;
          type?: string;
          bedrooms?: number;
          bathrooms?: number;
          declarationAccepted: boolean;
        }
      | undefined;

    if (includeProperty) {
      const pTitle = value("propertyTitle");
      const pAddress = value("propertyAddress");
      const pTown = value("propertyTown");
      const pDeclaration = formData.get("propertyDeclaration") === "on";

      if (pTitle.length < 5) {
        errors.propertyTitle = "Please enter a property title.";
      }
      if (pAddress.length < 5) {
        errors.propertyAddress = "Please enter the property address.";
      }
      if (!pTown) {
        errors.propertyTown = "Please select the property town.";
      }
      if (!pDeclaration) {
        errors.propertyDeclaration =
          "You must confirm you own the property or have permission to advertise it.";
      }

      if (Object.keys(errors).length === 0) {
        initialProperty = {
          title: pTitle,
          address: pAddress,
          town: pTown,
          lga: value("propertyLga") || undefined,
          type: value("propertyType") || undefined,
          bedrooms: value("bedrooms") ? Number(value("bedrooms")) : undefined,
          bathrooms: value("bathrooms")
            ? Number(value("bathrooms"))
            : undefined,
          declarationAccepted: true,
        };
      }
    }

    // Declarations
    const allDeclarationsAccepted = landlordDeclarations.every(
      (_, index) => acceptedDeclarations[index]
    );

    if (!allDeclarationsAccepted) {
      errors.declarations = "Please accept all declarations to continue.";
    }

    const terms = formData.get("terms") === "on";
    if (!terms) {
      errors.terms = "You must accept the terms and privacy policy.";
    }

    return { errors, initialProperty };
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
    const state = value("state");
    const town = value("town");
    const propertyOwnership = ownershipTypes.find(
      (option) => option.value === ownershipType
    )?.label;

    const { errors, initialProperty } = collectErrors(formData);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      await submitLandlordApplication({
        fullName,
        email,
        phone: phone || undefined,
        password,
        residentialAddress,
        lga: lga || undefined,
        propertyOwnership: propertyOwnership ?? ownershipType,
        ownershipType: ownershipType as
          | "OWNER"
          | "PROPERTY_MANAGER"
          | "COMPANY_REPRESENTATIVE"
          | "OTHER",
        state,
        town,
        idType,
        ownerFullName:
          ownershipType === "PROPERTY_MANAGER"
            ? value("ownerFullName")
            : undefined,
        ownerContact:
          ownershipType === "PROPERTY_MANAGER"
            ? value("ownerContact") || undefined
            : undefined,
        companyName:
          ownershipType === "COMPANY_REPRESENTATIVE"
            ? value("companyName")
            : undefined,
        companyRegistration:
          ownershipType === "COMPANY_REPRESENTATIVE"
            ? value("companyRegistration") || undefined
            : undefined,
        position:
          ownershipType === "COMPANY_REPRESENTATIVE"
            ? value("position") || undefined
            : undefined,
        otherExplanation:
          ownershipType === "OTHER" ? value("otherExplanation") : undefined,
        initialProperty,
        declarations: {
          items: landlordDeclarations,
          policyVersion: POLICY_VERSION,
        },
      });

      // Sign in as the pending applicant so documents can be uploaded.
      await login(email, password);

      // Stage and upload verification documents.
      const pendingUploads: PendingUpload[] = [];

      if (identityDocument) {
        pendingUploads.push({
          file: identityDocument,
          category: "IDENTITY",
        });
      }
      if (ownershipType === "OWNER" && ownershipDocument) {
        pendingUploads.push({
          file: ownershipDocument,
          category: "OWNERSHIP",
        });
      }
      if (managementAgreement) {
        pendingUploads.push({
          file: managementAgreement,
          category: "MANAGEMENT_AGREEMENT",
        });
      }
      if (authorizationLetter) {
        pendingUploads.push({
          file: authorizationLetter,
          category: "AUTHORIZATION_LETTER",
        });
      }
      if (companyDocument) {
        pendingUploads.push({
          file: companyDocument,
          category: "COMPANY_REGISTRATION",
        });
      }
      if (supportingDocument) {
        pendingUploads.push({
          file: supportingDocument,
          category: "OTHER",
        });
      }
      for (const photo of propertyPhotos) {
        pendingUploads.push({
          file: photo,
          category: "PROPERTY_EVIDENCE",
        });
      }

      const { failed } = await uploadPendingFiles(pendingUploads);

      // Submit identity verification (provider or manual review).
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
            Your landlord application and verification documents have been
            received and are pending administrative review. You will be able
            to access landlord features once your account has been approved.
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
            href="/register"
            className="mb-4 inline-flex w-fit items-center gap-1.5 text-sm text-[#A1A1AA] transition hover:text-[#60A5FA]"
          >
            ← Back to registration
          </Link>

          <h1 className="text-center text-2xl font-bold tracking-tight">
            Become A Landlord
          </h1>

          <p className="mx-auto mt-2 max-w-[460px] text-center text-sm leading-6 text-[#A1A1AA]">
            Submit your landlord application with identity and ownership
            verification. Our team reviews every application before
            activation.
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
                    <label htmlFor="state" className={labelClass}>
                      State
                    </label>
                    <input
                      id="state"
                      name="state"
                      type="text"
                      placeholder="e.g. Osun State"
                      required
                      className={inputClass}
                    />
                    {fieldErrors.state && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.state}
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

                  <div>
                    <label htmlFor="town" className={labelClass}>
                      Town
                    </label>
                    <select
                      id="town"
                      name="town"
                      required
                      defaultValue=""
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select your town
                      </option>
                      {osunTowns.map((townOption) => (
                        <option key={townOption} value={townOption}>
                          {townOption}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.town && (
                      <p className="mt-1 text-xs text-red-400">
                        {fieldErrors.town}
                      </p>
                    )}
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
                  hint="Passport, driver's licence, NIN slip, voter's card or other government ID. JPG, PNG, WEBP or PDF."
                  onFileSelected={setIdentityDocument}
                  error={fieldErrors.identityDocument}
                />
              </>

              <>
                <div>
                  <label htmlFor="ownershipType" className={labelClass}>
                    Your relationship to the property
                  </label>
                  <select
                    id="ownershipType"
                    name="ownershipType"
                    required
                    value={ownershipType}
                    onChange={(event) => setOwnershipType(event.target.value)}
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select ownership type
                    </option>
                    {ownershipTypes.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.ownershipType && (
                    <p className="mt-1 text-xs text-red-400">
                      {fieldErrors.ownershipType}
                    </p>
                  )}
                </div>

                {ownershipType === "OWNER" && (
                  <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
                    <p className="text-sm font-medium text-white">
                      Ownership evidence
                    </p>
                    <p className="text-xs text-zinc-500">
                      Upload a Certificate of Occupancy, Deed of Assignment or
                      other credible ownership document.
                    </p>
                    <FileField
                      id="ownershipDocument"
                      label="Ownership document"
                      hint="C of O, deed of assignment, survey or other ownership evidence."
                      onFileSelected={setOwnershipDocument}
                    />
                  </div>
                )}

                {ownershipType === "PROPERTY_MANAGER" && (
                  <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
                    <p className="text-sm font-medium text-white">
                      Management details
                    </p>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="ownerFullName" className={labelClass}>
                          Property owner's full name
                        </label>
                        <input
                          id="ownerFullName"
                          name="ownerFullName"
                          type="text"
                          className={inputClass}
                        />
                        {fieldErrors.ownerFullName && (
                          <p className="mt-1 text-xs text-red-400">
                            {fieldErrors.ownerFullName}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="ownerContact" className={labelClass}>
                          Owner contact (optional)
                        </label>
                        <input
                          id="ownerContact"
                          name="ownerContact"
                          type="text"
                          placeholder="Phone or email"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <FileField
                      id="managementAgreement"
                      label="Property management agreement"
                      required
                      onFileSelected={setManagementAgreement}
                      error={fieldErrors.managementAgreement}
                    />
                    <FileField
                      id="authorizationLetter"
                      label="Signed authorisation letter"
                      required
                      onFileSelected={setAuthorizationLetter}
                      error={fieldErrors.authorizationLetter}
                    />
                  </div>
                )}

                {ownershipType === "COMPANY_REPRESENTATIVE" && (
                  <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
                    <p className="text-sm font-medium text-white">
                      Company details
                    </p>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="companyName" className={labelClass}>
                          Company name
                        </label>
                        <input
                          id="companyName"
                          name="companyName"
                          type="text"
                          className={inputClass}
                        />
                        {fieldErrors.companyName && (
                          <p className="mt-1 text-xs text-red-400">
                            {fieldErrors.companyName}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor="companyRegistration"
                          className={labelClass}
                        >
                          RC / registration number (optional)
                        </label>
                        <input
                          id="companyRegistration"
                          name="companyRegistration"
                          type="text"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="position" className={labelClass}>
                          Your position
                        </label>
                        <input
                          id="position"
                          name="position"
                          type="text"
                          placeholder="e.g. Director, Property Manager"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <FileField
                      id="companyDocument"
                      label="Evidence of authority to represent the company"
                      required
                      hint="Board resolution, power of attorney, or authorisation letter."
                      onFileSelected={setCompanyDocument}
                      error={fieldErrors.companyDocument}
                    />
                  </div>
                )}

                {ownershipType === "OTHER" && (
                  <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
                    <div>
                      <label htmlFor="otherExplanation" className={labelClass}>
                        Explain your relationship to the property
                      </label>
                      <textarea
                        id="otherExplanation"
                        name="otherExplanation"
                        rows={3}
                        placeholder="Describe how you are authorised to advertise this property..."
                        className={`${inputClass} h-auto py-3 leading-6`}
                      />
                      {fieldErrors.otherExplanation && (
                        <p className="mt-1 text-xs text-red-400">
                          {fieldErrors.otherExplanation}
                        </p>
                      )}
                    </div>
                    <FileField
                      id="supportingDocument"
                      label="Supporting evidence"
                      hint="Any document that supports your claim."
                      onFileSelected={setSupportingDocument}
                    />
                  </div>
                )}
              </>

              <>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#A1A1AA]">
                  <input
                    type="checkbox"
                    checked={includeProperty}
                    onChange={(event) =>
                      setIncludeProperty(event.target.checked)
                    }
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  I want to submit a property for verification
                </label>

                {includeProperty && (
                  <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0F0F10] p-3.5">
                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="propertyTitle" className={labelClass}>
                          Property title
                        </label>
                        <input
                          id="propertyTitle"
                          name="propertyTitle"
                          type="text"
                          placeholder="e.g. 3-bedroom flat, Osogbo"
                          className={inputClass}
                        />
                        {fieldErrors.propertyTitle && (
                          <p className="mt-1 text-xs text-red-400">
                            {fieldErrors.propertyTitle}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="propertyType" className={labelClass}>
                          Property type
                        </label>
                        <select
                          id="propertyType"
                          name="propertyType"
                          defaultValue=""
                          className={inputClass}
                        >
                          <option value="">Select type</option>
                          {propertyTypes.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="propertyAddress" className={labelClass}>
                          Property address
                        </label>
                        <input
                          id="propertyAddress"
                          name="propertyAddress"
                          type="text"
                          placeholder="Street, landmark, area"
                          className={inputClass}
                        />
                        {fieldErrors.propertyAddress && (
                          <p className="mt-1 text-xs text-red-400">
                            {fieldErrors.propertyAddress}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="propertyTown" className={labelClass}>
                          Town
                        </label>
                        <select
                          id="propertyTown"
                          name="propertyTown"
                          required={includeProperty}
                          defaultValue=""
                          className={inputClass}
                        >
                          <option value="" disabled>
                            Select town
                          </option>
                          {osunTowns.map((townOption) => (
                            <option key={townOption} value={townOption}>
                              {townOption}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.propertyTown && (
                          <p className="mt-1 text-xs text-red-400">
                            {fieldErrors.propertyTown}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="propertyLga" className={labelClass}>
                          LGA
                        </label>
                        <input
                          id="propertyLga"
                          name="propertyLga"
                          type="text"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="bedrooms" className={labelClass}>
                          Bedrooms
                        </label>
                        <input
                          id="bedrooms"
                          name="bedrooms"
                          type="number"
                          min="0"
                          max="30"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="bathrooms" className={labelClass}>
                          Bathrooms
                        </label>
                        <input
                          id="bathrooms"
                          name="bathrooms"
                          type="number"
                          min="0"
                          max="30"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-white">
                        Property photographs (up to 3)
                      </label>
                      <FileField
                        id="propertyPhoto"
                        label="Add photo"
                        hint="Exterior, interior and key rooms."
                        onFileSelected={handlePropertyPhotoSelect}
                      />
                      {propertyPhotos.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {propertyPhotos.map((photo, index) => (
                            <li
                              key={`${photo.name}-${index}`}
                              className="flex items-center justify-between rounded-lg border border-[#262626] bg-[#0F0F10] px-3 py-2 text-xs text-[#A1A1AA]"
                            >
                              <span className="truncate">{photo.name}</span>
                              <button
                                type="button"
                                onClick={() => removePropertyPhoto(index)}
                                className="ml-3 text-red-400 transition hover:text-red-300"
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[#A1A1AA]">
                      <input
                        type="checkbox"
                        name="propertyDeclaration"
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#2563EB]"
                      />
                      <span>
                        I declare that I own this property or have legal
                        permission to advertise it.
                      </span>
                    </label>
                    {fieldErrors.propertyDeclaration && (
                      <p className="text-xs text-red-400">
                        {fieldErrors.propertyDeclaration}
                      </p>
                    )}
                  </div>
                )}
              </>

              <>
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  {landlordDeclarations.map((declaration, index) => (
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