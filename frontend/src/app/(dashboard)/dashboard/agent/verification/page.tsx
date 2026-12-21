"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  FileText,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserRound,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ApiError } from "@/lib/api";
import {
  ACCEPTED_FILE_TYPES,
  isAcceptedFile,
  MAX_FILE_SIZE_BYTES,
} from "@/components/auth/file-field";
import {
  deleteMyDocument,
  getVerificationHistory,
  getVerificationStatus,
  submitIdentityVerification,
  submitPropertyVerification,
  updateVerificationProfile,
  uploadVerificationDocument,
  type DocumentCategory,
  type VerificationDocument,
  type VerificationHistoryEntry,
  type VerificationStatus,
} from "@/lib/verification";
import {
  listMyProperties,
  type MyProperty,
} from "@/lib/properties";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const categoryLabels: Record<string, string> = {
  IDENTITY: "Identity document",
  OWNERSHIP: "Ownership evidence",
  MANAGEMENT_AGREEMENT: "Management agreement",
  AUTHORIZATION_LETTER: "Authorisation letter",
  COMPANY_REGISTRATION: "Company registration",
  AGENCY_AFFILIATION: "Agency affiliation",
  PROFESSIONAL_REFERENCE: "Professional reference",
  PROPERTY_EVIDENCE: "Property evidence",
  OTHER: "Other document",
};

const categoryDescriptions: Record<string, string> = {
  IDENTITY: "Government-issued ID (NIN card, passport, driver's licence or voter's card). Upload front and back where applicable.",
  PROFESSIONAL_REFERENCE: "Professional licence, association membership card, or reference letter supporting your agency work.",
  AGENCY_AFFILIATION: "Proof of your affiliation with the agency you represent.",
  COMPANY_REGISTRATION: "Certificate of incorporation or business registration for your agency.",
  AUTHORIZATION_LETTER: "Letter authorising you to represent the agency.",
};

const statusStyles: Record<string, string> = {
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  ACCEPTED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  REQUIRES_CORRECTION: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  EXPIRED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  NOT_STARTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  NOT_APPLICABLE: "text-zinc-500 border-zinc-700/30 bg-zinc-700/10",
  UPLOADED: "text-zinc-300 border-zinc-500/30 bg-zinc-500/10",
  INCOMPLETE: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  ACTIVE: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
};

const statusMessages: Record<string, string> = {
  PENDING: "Your documents have been submitted and are waiting for review.",
  UNDER_REVIEW: "Our verification team is currently reviewing your information.",
  REQUIRES_CORRECTION:
    "Additional information is required. Review the administrator's feedback and submit the requested corrections.",
  VERIFIED: "Your verification has been approved.",
  REJECTED: "Your verification was not approved. Review the reason provided by the administrator.",
  EXPIRED: "Your verification document has expired. Upload a valid replacement.",
  NOT_STARTED: "This verification has not been started yet.",
};

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyles[status] ?? statusStyles.NOT_SUBMITTED}`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

function formatDate(value?: string | Date) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function historyLabel(entry: VerificationHistoryEntry): string {
  const map: Record<string, string> = {
    IDENTITY_VERIFICATION_SUBMITTED: "Identity verification submitted",
    PROPERTY_VERIFICATION_SUBMITTED: "Property verification submitted",
    VERIFICATION_PROFILE_UPDATED: "Professional profile updated",
    DOCUMENT_UPLOADED: "Document uploaded",
    DOCUMENT_DELETED: "Document deleted",
  };
  if (map[entry.action]) return map[entry.action];
  return entry.action.replace(/_/g, " ").toLowerCase();
}

type CategoryKey = "identity" | "professional" | "agency";

interface CategoryState {
  key: CategoryKey;
  title: string;
  icon: typeof ShieldCheck;
  status: string;
  detail?: string;
  submittedAt?: string;
  reviewedAt?: string;
  feedback?: string;
  docCategories: DocumentCategory[];
}

export default function AgentVerificationPage() {
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [documents, setDocuments] = useState<VerificationDocument[]>([]);
  const [history, setHistory] = useState<VerificationHistoryEntry[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingCategoryRef = useRef<DocumentCategory>("IDENTITY");
  const [idType, setIdType] = useState("");
  const [hasAgency, setHasAgency] = useState<boolean | null>(null);

  // Profile form state
  const [profile, setProfile] = useState({
    agencyName: "",
    businessAddress: "",
    businessPhone: "",
    businessEmail: "",
    agencyRegistration: "",
    professionalAssociation: "",
    operatingLocation: "",
    yearsOfExperience: "",
    specialization: "",
    languages: "",
    biography: "",
  });
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Property verification state
  const [propertyId, setPropertyId] = useState("");
  const [ownershipType, setOwnershipType] = useState("");
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const [statusData, docs, hist] = await Promise.all([
        getVerificationStatus(),
        import("@/lib/verification").then((m) => m.listMyDocuments()),
        getVerificationHistory().catch(() => [] as VerificationHistoryEntry[]),
      ]);

      setStatus(statusData);
      setDocuments(docs);
      setHistory(hist);

      const app = statusData.application;
      if (app && !profileLoaded) {
        setProfile({
          agencyName: app.agencyName ?? "",
          businessAddress: app.businessAddress ?? "",
          businessPhone: app.businessPhone ?? "",
          businessEmail: app.businessEmail ?? "",
          agencyRegistration: app.agencyRegistration ?? "",
          professionalAssociation: app.professionalAssociation ?? "",
          operatingLocation: app.operatingLocation ?? "",
          yearsOfExperience:
            app.yearsOfExperience !== undefined
              ? String(app.yearsOfExperience)
              : "",
          specialization: app.specialization ?? "",
          languages: (app.languages ?? []).join(", "),
          biography: app.biography ?? "",
        });
        setProfileLoaded(true);
        setHasAgency(Boolean(app.agencyName));
      }

      if (["LANDLORD", "AGENT"].includes(statusData.account.role)) {
        try {
          setProperties(await listMyProperties());
        } catch {
          // Property list optional.
        }
      }
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load verification status."
      );
    } finally {
      setIsLoading(false);
    }
  }, [profileLoaded]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleSection(key: string) {
    setOpenSections((current) => ({ ...current, [key]: !current[key] }));
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!isAcceptedFile(file) || file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        "Please choose a JPG, PNG, WEBP or PDF file up to 10 MB."
      );
      return;
    }

    setUploading(true);
    setErrorMessage("");
    setNotice("");

    try {
      await uploadVerificationDocument(
        file,
        pendingCategoryRef.current,
        "AGENT"
      );
      setNotice("Document uploaded and awaiting review.");
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Document upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  function pickFile(category: DocumentCategory) {
    pendingCategoryRef.current = category;
    fileInputRef.current?.click();
  }

  async function handleDeleteDocument(id: string) {
    setBusy(id);
    try {
      await deleteMyDocument(id);
      setNotice("Document removed.");
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Unable to delete."
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleIdentitySubmit() {
    if (!idType) {
      setErrorMessage("Please select your ID type.");
      return;
    }
    setBusy("identity");
    setErrorMessage("");
    try {
      await submitIdentityVerification(idType);
      setNotice("Identity verification submitted for review.");
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to submit identity verification."
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleProfileSave() {
    setBusy("profile");
    setErrorMessage("");
    setNotice("");
    try {
      await updateVerificationProfile({
        agencyName: profile.agencyName || undefined,
        businessAddress: profile.businessAddress || undefined,
        businessPhone: profile.businessPhone || undefined,
        businessEmail: profile.businessEmail || undefined,
        agencyRegistration: profile.agencyRegistration || undefined,
        professionalAssociation: profile.professionalAssociation || undefined,
        operatingLocation: profile.operatingLocation || undefined,
        yearsOfExperience:
          profile.yearsOfExperience !== ""
            ? Number(profile.yearsOfExperience)
            : undefined,
        specialization: profile.specialization || undefined,
        languages: profile.languages
          ? profile.languages
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean)
          : undefined,
        biography: profile.biography || undefined,
      });
      setNotice("Professional details saved.");
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to save profile details."
      );
    } finally {
      setBusy(null);
    }
  }

  async function handlePropertySubmit() {
    if (!propertyId || !ownershipType || evidenceIds.length === 0) {
      setErrorMessage(
        "Select a property, your relationship to it and at least one evidence document."
      );
      return;
    }
    setBusy("property");
    setErrorMessage("");
    try {
      await submitPropertyVerification({
        propertyId,
        ownershipType: ownershipType as
          | "OWNER"
          | "PROPERTY_MANAGER"
          | "COMPANY_REPRESENTATIVE"
          | "OTHER",
        evidenceDocumentIds: evidenceIds,
      });
      setNotice("Property verification submitted for review.");
      setPropertyId("");
      setOwnershipType("");
      setEvidenceIds([]);
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to submit property verification."
      );
    } finally {
      setBusy(null);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell
        title="Agent Verification"
        description="Complete your verification to build trust and establish your credibility on RentMe Osun."
        role="AGENT"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
            />
          ))}
        </div>
        <div className="mt-6 h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]" />
      </DashboardShell>
    );
  }

  if (!status) {
    return (
      <DashboardShell
        title="Agent Verification"
        description="Complete your verification to build trust and establish your credibility on RentMe Osun."
        role="AGENT"
      >
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300">
          {errorMessage || "Unable to load verification information."}{" "}
          <button
            onClick={() => {
              setIsLoading(true);
              void load();
            }}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      </DashboardShell>
    );
  }

  const app = status.application;
  const agencyDocs = documents.filter((d) =>
    ["AGENCY_AFFILIATION", "COMPANY_REGISTRATION", "AUTHORIZATION_LETTER"].includes(
      d.category
    )
  );
  const profDocs = documents.filter(
    (d) => d.category === "PROFESSIONAL_REFERENCE"
  );
  const identityDocs = documents.filter((d) => d.category === "IDENTITY");
  const otherDocs = documents.filter(
    (d) =>
      !["IDENTITY", "PROFESSIONAL_REFERENCE", "AGENCY_AFFILIATION", "COMPANY_REGISTRATION", "AUTHORIZATION_LETTER"].includes(
        d.category
      )
  );

  function deriveDocStatus(docs: VerificationDocument[]): string {
    if (docs.length === 0) return "NOT_STARTED";
    if (docs.some((d) => d.status === "REJECTED")) return "REQUIRES_CORRECTION";
    if (docs.some((d) => d.status === "UNDER_REVIEW")) return "UNDER_REVIEW";
    if (docs.every((d) => d.status === "ACCEPTED")) return "VERIFIED";
    return "PENDING";
  }

  const categories: CategoryState[] = [
    {
      key: "identity",
      title: "Identity Verification",
      icon: ShieldCheck,
      status: status.identity.status,
      detail: status.identity.provider
        ? `Provider: ${status.identity.provider}`
        : undefined,
      reviewedAt: status.identity.verifiedAt,
      feedback: status.identity.failureReason,
      docCategories: ["IDENTITY"],
    },
    {
      key: "professional",
      title: "Professional Verification",
      icon: UserRound,
      status:
        status.account.status === "ACTIVE"
          ? "VERIFIED"
          : status.account.status === "PENDING"
            ? "UNDER_REVIEW"
            : status.account.status === "REJECTED"
              ? "REJECTED"
              : status.account.status === "SUSPENDED"
                ? "SUSPENDED"
                : profDocs.length > 0 || Boolean(app?.professionalAssociation)
                  ? deriveDocStatus(profDocs)
                  : "NOT_STARTED",
      detail:
        app?.yearsOfExperience !== undefined
          ? `${app.yearsOfExperience} years of experience`
          : undefined,
      feedback:
        app?.informationRequested || app?.rejectionReason || undefined,
      docCategories: ["PROFESSIONAL_REFERENCE"],
    },
    {
      key: "agency",
      title: "Agency Verification",
      icon: Building2,
      status:
        hasAgency === false && !app?.agencyName
          ? "NOT_APPLICABLE"
          : agencyDocs.length > 0
            ? deriveDocStatus(agencyDocs)
            : app?.agencyName
              ? "INCOMPLETE"
              : "NOT_STARTED",
      detail: app?.agencyName ? `Agency: ${app.agencyName}` : undefined,
      docCategories: ["AGENCY_AFFILIATION", "COMPANY_REGISTRATION", "AUTHORIZATION_LETTER"],
    },
  ];

  const overallStatus =
    status.account.status === "ACTIVE"
      ? "VERIFIED"
      : status.account.status === "PENDING"
        ? "UNDER_REVIEW"
        : status.account.status === "REJECTED"
          ? "REJECTED"
          : status.account.status === "SUSPENDED"
            ? "SUSPENDED"
            : "NOT_STARTED";

  const actionLabel =
    overallStatus === "UNDER_REVIEW" || overallStatus === "VERIFIED"
      ? "View Status"
      : categories.some((c) => c.status === "REQUIRES_CORRECTION")
        ? "Continue Verification"
        : "Update Documents";

  const docGroups: Array<{
    title: string;
    description: string;
    categories: DocumentCategory[];
  }> = [
    {
      title: "Identity documents",
      description:
        "Government-issued identification. Accepted formats: JPG, PNG, WEBP or PDF up to 10 MB.",
      categories: ["IDENTITY"],
    },
    {
      title: "Professional documents",
      description:
        "Licences, association cards or reference letters supporting your professional standing.",
      categories: ["PROFESSIONAL_REFERENCE"],
    },
    {
      title: "Agency documents",
      description:
        "Only required if you operate under an agency. Include affiliation proof, registration and authorisation letters.",
      categories: [
        "AGENCY_AFFILIATION",
        "COMPANY_REGISTRATION",
        "AUTHORIZATION_LETTER",
      ],
    },
    {
      title: "Other documents",
      description: "Any additional supporting evidence requested by the review team.",
      categories: ["OTHER", "OWNERSHIP", "MANAGEMENT_AGREEMENT", "PROPERTY_EVIDENCE"],
    },
  ];

  return (
    <DashboardShell
      title="Agent Verification"
      description="Complete your verification to build trust and establish your credibility on RentMe Osun."
      role="AGENT"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        onChange={handleFile}
        className="hidden"
      />

      {errorMessage && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {/* Admin feedback banner */}
      {(app?.informationRequested || app?.rejectionReason || status.identity.failureReason) && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
            <XCircle size={16} />
            Administrator feedback
          </p>
          {status.identity.failureReason && (
            <p className="mt-2 text-sm text-amber-100/80">
              Identity: {status.identity.failureReason}
            </p>
          )}
          {app?.informationRequested && (
            <p className="mt-2 text-sm text-amber-100/80">
              Information requested: {app.informationRequested}
            </p>
          )}
          {app?.rejectionReason && (
            <p className="mt-2 text-sm text-amber-100/80">
              Rejection reason: {app.rejectionReason}
            </p>
          )}
          {app?.reviewNotes && (
            <p className="mt-2 text-xs text-zinc-400">
              Review notes: {app.reviewNotes}
            </p>
          )}
        </div>
      )}

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Overall status
          </p>
          <div className="mt-3 flex items-center justify-between">
            <Badge status={overallStatus} />
            <button
              onClick={() => {
                const el = document.getElementById("verification-workspace");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              {actionLabel}
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
            {statusMessages[overallStatus] ??
              "Verification is controlled by the RentMe Osun review team."}
          </p>
        </div>

        {categories.map((cat) => {
          const Icon = cat.icon;
          const latestDoc = documents
            .filter((d) => cat.docCategories.includes(d.category))
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )[0];
          return (
            <div
              key={cat.key}
              className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5"
            >
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <Icon size={14} className="text-[#60A5FA]" />
                {cat.title}
              </p>
              <div className="mt-3">
                <Badge status={cat.status} />
              </div>
              {cat.detail && (
                <p className="mt-2 text-[11px] text-zinc-500">{cat.detail}</p>
              )}
              {latestDoc && (
                <p className="mt-1 text-[11px] text-zinc-600">
                  Last submission: {formatDate(latestDoc.createdAt)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div id="verification-workspace" className="space-y-6">
        {/* Progress / category detail cards */}
        <div className="grid gap-4 lg:grid-cols-3">
          {categories.map((cat) => {
            const isOpen = Boolean(openSections[cat.key]);
            const Icon = cat.icon;
            const catDocs = documents.filter((d) =>
              cat.docCategories.includes(d.category)
            );
            const latestReview = catDocs
              .map((d) => d.reviewedAt)
              .filter(Boolean)
              .sort()
              .pop();
            const latestSubmit = catDocs
              .map((d) => d.createdAt)
              .sort()
              .pop();
            const feedback =
              cat.feedback ??
              catDocs.find((d) => d.rejectionReason)?.rejectionReason;

            return (
              <div
                key={cat.key}
                className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(cat.key)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Icon size={16} className="text-[#60A5FA]" />
                    {cat.title}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-zinc-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <div className="mt-3 flex items-center justify-between">
                  <Badge status={cat.status} />
                  {cat.status === "VERIFIED" && (
                    <CheckCircle2 size={16} className="text-emerald-400" />
                  )}
                </div>

                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Documents</dt>
                    <dd className="text-zinc-300">{catDocs.length} uploaded</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Last submission</dt>
                    <dd className="text-zinc-300">
                      {latestSubmit ? formatDate(latestSubmit) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Last review</dt>
                    <dd className="text-zinc-300">
                      {latestReview ? formatDate(latestReview) : "—"}
                    </dd>
                  </div>
                </dl>

                {statusMessages[cat.status] && cat.status !== "VERIFIED" && (
                  <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
                    {statusMessages[cat.status]}
                  </p>
                )}
                {feedback && (
                  <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-200/90">
                    {feedback}
                  </p>
                )}

                {isOpen && (
                  <div className="mt-4 border-t border-white/[0.06] pt-4">
                    {cat.key === "identity" && (
                      <div className="space-y-3">
                        <p className="text-xs text-zinc-400">
                          Your legal name, phone and address are taken from your
                          account profile. Choose the ID type matching the
                          document you upload — uploading alone does not verify
                          your identity.
                        </p>
                        <select
                          value={idType}
                          onChange={(e) => setIdType(e.target.value)}
                          className={inputClass}
                        >
                          <option value="">Select ID type</option>
                          <option value="NIN">National ID (NIN)</option>
                          <option value="BVN">BVN</option>
                          <option value="PASSPORT">International Passport</option>
                          <option value="DRIVERS_LICENSE">Driver&apos;s Licence</option>
                          <option value="VOTERS_CARD">Voter&apos;s Card</option>
                          <option value="OTHER_GOVERNMENT_ID">
                            Other Government ID
                          </option>
                        </select>
                        <button
                          type="button"
                          onClick={handleIdentitySubmit}
                          disabled={
                            busy === "identity" ||
                            ["PENDING", "UNDER_REVIEW", "VERIFIED"].includes(
                              status.identity.status
                            )
                          }
                          className="flex h-10 w-full items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busy === "identity"
                            ? "Submitting..."
                            : "Submit identity for verification"}
                        </button>
                        {identityDocs.length > 0 && (
                          <DocumentList
                            documents={identityDocs}
                            busy={busy}
                            onDelete={handleDeleteDocument}
                            onReplace={pickFile}
                          />
                        )}
                      </div>
                    )}

                    {cat.key === "professional" && (
                      <div className="space-y-3">
                        <p className="text-xs text-zinc-400">
                          Update your professional profile below. Professional
                          verification is approved by the review team after
                          they assess your application and documents.
                        </p>
                        {profDocs.length > 0 && (
                          <DocumentList
                            documents={profDocs}
                            busy={busy}
                            onDelete={handleDeleteDocument}
                            onReplace={pickFile}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            document
                              .getElementById("professional-profile")
                              ?.scrollIntoView({ behavior: "smooth" })
                          }
                          className="text-xs font-semibold text-[#60A5FA] hover:underline"
                        >
                          Edit professional details
                        </button>
                      </div>
                    )}

                    {cat.key === "agency" && (
                      <div className="space-y-3">
                        {hasAgency === false && !app?.agencyName ? (
                          <p className="text-xs text-zinc-400">
                            You appear to operate independently. If you work
                            under an agency, add your agency details in the
                            professional profile section and upload supporting
                            documents here.
                          </p>
                        ) : (
                          <p className="text-xs text-zinc-400">
                            Agency verification applies because your profile
                            lists an agency. Upload proof of affiliation,
                            registration and authorisation documents.
                          </p>
                        )}
                        {agencyDocs.length > 0 && (
                          <DocumentList
                            documents={agencyDocs}
                            busy={busy}
                            onDelete={handleDeleteDocument}
                            onReplace={pickFile}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Professional & agency profile form */}
        <div
          id="professional-profile"
          className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5 sm:p-6"
        >
          <h3 className="text-sm font-semibold text-white">
            Professional &amp; agency details
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            These details are reviewed by the verification team. Saving them
            does not change your verification status.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Operating location (town / LGA, Osun State)
              </span>
              <input
                className={inputClass}
                value={profile.operatingLocation}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    operatingLocation: e.target.value,
                  }))
                }
                placeholder="e.g. Osogbo, Osun State"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Years of experience
              </span>
              <input
                type="number"
                min={0}
                max={80}
                className={inputClass}
                value={profile.yearsOfExperience}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    yearsOfExperience: e.target.value,
                  }))
                }
                placeholder="e.g. 5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Specialisation / areas of operation
              </span>
              <input
                className={inputClass}
                value={profile.specialization}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, specialization: e.target.value }))
                }
                placeholder="e.g. Residential sales in Osogbo and Ilesa"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Languages
              </span>
              <input
                className={inputClass}
                value={profile.languages}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, languages: e.target.value }))
                }
                placeholder="Comma separated, e.g. English, Yoruba"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Professional biography
              </span>
              <textarea
                rows={3}
                maxLength={2000}
                className={`${inputClass} h-auto py-2.5`}
                value={profile.biography}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, biography: e.target.value }))
                }
                placeholder="Briefly describe your experience and professional background."
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                Professional association (optional)
              </span>
              <input
                className={inputClass}
                value={profile.professionalAssociation}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    professionalAssociation: e.target.value,
                  }))
                }
                placeholder="e.g. Nigerian Institution of Estate Surveyors and Valuers"
              />
            </label>
          </div>

          {/* Agency section — conditional */}
          <div className="mt-6 rounded-xl border border-white/[0.06] bg-black/30 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-white">
              <input
                type="checkbox"
                checked={hasAgency === true}
                onChange={(e) => setHasAgency(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
              I operate under an agency
            </label>

            {hasAgency === true && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Agency name
                  </span>
                  <input
                    className={inputClass}
                    value={profile.agencyName}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, agencyName: e.target.value }))
                    }
                    placeholder="Agency name"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Agency registration number
                  </span>
                  <input
                    className={inputClass}
                    value={profile.agencyRegistration}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        agencyRegistration: e.target.value,
                      }))
                    }
                    placeholder="RC / registration number"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Agency address
                  </span>
                  <input
                    className={inputClass}
                    value={profile.businessAddress}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        businessAddress: e.target.value,
                      }))
                    }
                    placeholder="Street, town, LGA, Osun State"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Agency phone
                  </span>
                  <input
                    className={inputClass}
                    value={profile.businessPhone}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        businessPhone: e.target.value,
                      }))
                    }
                    placeholder="+234 ..."
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Agency email
                  </span>
                  <input
                    type="email"
                    className={inputClass}
                    value={profile.businessEmail}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        businessEmail: e.target.value,
                      }))
                    }
                    placeholder="agency@example.com"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleProfileSave}
              disabled={busy === "profile"}
              className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {busy === "profile" && <Loader2 size={15} className="animate-spin" />}
              <Pencil size={14} />
              Save details
            </button>
          </div>
        </div>

        {/* Document upload groups */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Supporting documents
          </h3>
          {docGroups.map((group) => {
            const groupDocs = documents.filter((d) =>
              group.categories.includes(d.category)
            );
            return (
              <div
                key={group.title}
                className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {group.title}
                    </h4>
                    <p className="mt-1 text-xs text-zinc-500">
                      {group.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.categories
                      .filter((c) => c !== "OTHER" || groupDocs.length === 0)
                      .slice(0, 3)
                      .map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => pickFile(cat)}
                          disabled={uploading}
                          className="flex h-9 items-center gap-1.5 rounded-lg border border-[#262626] px-3 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white disabled:opacity-50"
                        >
                          <UploadCloud size={13} />
                          {categoryLabels[cat]}
                        </button>
                      ))}
                    {group.title === "Other documents" && (
                      <button
                        type="button"
                        onClick={() => pickFile("OTHER")}
                        disabled={uploading}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-[#262626] px-3 text-xs font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white disabled:opacity-50"
                      >
                        <UploadCloud size={13} />
                        Upload
                      </button>
                    )}
                  </div>
                </div>

                {groupDocs.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {groupDocs.map((doc) => (
                      <DocumentRow
                        key={doc.id}
                        doc={doc}
                        busy={busy === doc.id}
                        onDelete={handleDeleteDocument}
                        onReplace={pickFile}
                      />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Property verification (agents who own/manage listings) */}
        {properties.length > 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-white">
              Property verification
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Each property is reviewed independently. Approval requires an
              administrator to verify the evidence.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select property</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.verificationStatus}
                  </option>
                ))}
              </select>
              <select
                value={ownershipType}
                onChange={(e) => setOwnershipType(e.target.value)}
                className={inputClass}
              >
                <option value="">Your relationship to it</option>
                <option value="OWNER">Owner</option>
                <option value="PROPERTY_MANAGER">Property manager</option>
                <option value="COMPANY_REPRESENTATIVE">
                  Company representative
                </option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            {documents.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Evidence documents
                </p>
                <div className="flex flex-wrap gap-2">
                  {documents.map((doc) => {
                    const selected = evidenceIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() =>
                          setEvidenceIds((current) =>
                            selected
                              ? current.filter((id) => id !== doc.id)
                              : [...current, doc.id]
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                          selected
                            ? "border-[#3B82F6]/60 bg-[#2563EB]/15 text-white"
                            : "border-[#262626] text-zinc-400 hover:border-[#3B82F6]/40"
                        }`}
                      >
                        {doc.originalFilename}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handlePropertySubmit}
              disabled={busy === "property"}
              className="mt-4 flex h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {busy === "property" ? "Submitting..." : "Submit for review"}
            </button>

            {status.properties.length > 0 && (
              <ul className="mt-4 space-y-2">
                {status.properties.map((pv) => (
                  <li
                    key={pv.id}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-black/40 px-3 py-2.5 text-xs"
                  >
                    <span className="text-zinc-300">
                      {pv.ownershipType.replace(/_/g, " ")}
                    </span>
                    <Badge status={pv.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Verification history */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#0F0F10] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <History size={15} className="text-[#60A5FA]" />
            Verification history
          </h3>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-zinc-500">
              No verification activity recorded yet.
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-start gap-3 border-l-2 border-[#2563EB]/30 pl-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-200">
                      {historyLabel(entry)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {formatDate(entry.createdAt)}
                      {entry.newStatus && ` · ${entry.newStatus.replace(/_/g, " ")}`}
                      {entry.reason && ` — ${entry.reason}`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className="flex items-center gap-2 text-[11px] text-zinc-600">
          <RefreshCw size={11} />
          Verification decisions are made exclusively by authorised RentMe Osun
          administrators. Uploaded documents are stored privately and are never
          publicly accessible.
          <Link href="/dashboard" className="ml-1 text-[#60A5FA] hover:underline">
            Back to dashboard
          </Link>
        </p>
      </div>
    </DashboardShell>
  );
}

function DocumentList({
  documents,
  busy,
  onDelete,
  onReplace,
}: {
  documents: VerificationDocument[];
  busy: string | null;
  onDelete: (id: string) => void;
  onReplace: (category: DocumentCategory) => void;
}) {
  return (
    <ul className="space-y-2">
      {documents.map((doc) => (
        <DocumentRow
          key={doc.id}
          doc={doc}
          busy={busy === doc.id}
          onDelete={onDelete}
          onReplace={onReplace}
        />
      ))}
    </ul>
  );
}

function DocumentRow({
  doc,
  busy,
  onDelete,
  onReplace,
}: {
  doc: VerificationDocument;
  busy: boolean;
  onDelete: (id: string) => void;
  onReplace: (category: DocumentCategory) => void;
}) {
  return (
    <li className="rounded-lg border border-white/5 bg-black/40 px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <FileText size={15} className="shrink-0 text-[#60A5FA]" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white">
              {doc.originalFilename}
            </p>
            <p className="text-[11px] text-zinc-500">
              {categoryLabels[doc.category] ?? doc.category} ·{" "}
              {formatFileSize(doc.fileSize)} · {formatDate(doc.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge status={doc.status} />
          {["UPLOADED", "REJECTED"].includes(doc.status) && (
            <>
              <button
                type="button"
                onClick={() => onReplace(doc.category)}
                className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[#60A5FA] transition hover:bg-[#2563EB]/10"
              >
                <RefreshCw size={11} />
                Replace
              </button>
              <button
                type="button"
                onClick={() => onDelete(doc.id)}
                disabled={busy}
                aria-label="Delete document"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
              </button>
            </>
          )}
        </div>
      </div>
      {doc.rejectionReason && (
        <p className="mt-2 rounded-md border border-red-500/20 bg-red-500/[0.06] px-2.5 py-1.5 text-[11px] text-red-200/90">
          {doc.rejectionReason}
        </p>
      )}
      {doc.reviewedAt && (
        <p className="mt-1 text-[10px] text-zinc-600">
          Reviewed {formatDate(doc.reviewedAt)}
        </p>
      )}
    </li>
  );
}
