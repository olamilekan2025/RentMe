"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  FileText,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";

import {
  deleteMyDocument,
  getVerificationStatus,
  submitIdentityVerification,
  submitPropertyVerification,
  uploadVerificationDocument,
  type VerificationDocument,
  type VerificationStatus,
} from "@/lib/verification";
import {
  listMyProperties,
  type MyProperty,
} from "@/lib/properties";
import { ApiError } from "@/lib/api";
import {
  ACCEPTED_FILE_TYPES,
  isAcceptedFile,
  MAX_FILE_SIZE_BYTES,
} from "@/components/auth/file-field";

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

const statusStyles: Record<string, string> = {
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
  UPLOADED: "text-zinc-300 border-zinc-500/30 bg-zinc-500/10",
  ACCEPTED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  EXPIRED: "text-amber-300 border-amber-500/30 bg-amber-500/10",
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

export default function ApplicantVerificationPanel({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [documents, setDocuments] = useState<VerificationDocument[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadCategory, setUploadCategory] = useState("OTHER");
  const [idType, setIdType] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [ownershipType, setOwnershipType] = useState("");
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [statusData, docs] = await Promise.all([
        getVerificationStatus(),
        import("@/lib/verification").then((m) => m.listMyDocuments()),
      ]);

      setStatus(statusData);
      setDocuments(docs);

      if (["LANDLORD", "AGENT"].includes(statusData.account.role)) {
        try {
          setProperties(await listMyProperties());
        } catch {
          // Property list is optional — non-active or no listings yet.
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
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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
        uploadCategory as VerificationDocument["category"],
        status?.account.role === "LANDLORD" ||
          status?.account.role === "AGENT"
          ? (status.account.role as "LANDLORD" | "AGENT")
          : undefined
      );
      setNotice("Document uploaded successfully.");
      await load();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Document upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDocument(id: string) {
    setBusy(id);
    try {
      await deleteMyDocument(id);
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

  async function handlePropertySubmit() {
    if (!propertyId || !ownershipType || evidenceIds.length === 0) {
      setErrorMessage(
        "Select a property, ownership type and at least one evidence document."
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
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
      </div>
    );
  }

  if (!status) {
    return (
      <p className="text-sm text-zinc-500">
        Unable to load verification information.
      </p>
    );
  }

  const isPrivileged = ["LANDLORD", "AGENT"].includes(
    status.account.role
  );

  return (
    <div className={compact ? "space-y-5" : "space-y-6"}>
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

      {/* Status overview */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <ShieldCheck size={14} className="text-[#60A5FA]" />
            Identity
          </p>
          <div className="mt-2">
            <Badge status={status.identity.status} />
          </div>
          {status.identity.failureReason && (
            <p className="mt-2 text-[11px] text-zinc-500">
              {status.identity.failureReason}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <BadgeCheck size={14} className="text-[#60A5FA]" />
            Professional
          </p>
          <div className="mt-2">
            <Badge status={status.professional.status} />
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <FileText size={14} className="text-[#60A5FA]" />
            Documents
          </p>
          <p className="mt-2 text-sm font-semibold text-white">
            {documents.length} uploaded
          </p>
        </div>
      </div>

      {isPrivileged && (
        <>
          {/* Identity submission */}
          <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-5">
            <h3 className="text-sm font-semibold text-white">
              Submit identity verification
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Choose the ID type matching the document you uploaded. A
              reviewer or verification provider will confirm it — uploading a
              document alone does not verify your identity.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <select
                value={idType}
                onChange={(event) => setIdType(event.target.value)}
                className={`${inputClass} sm:max-w-xs`}
              >
                <option value="">Select ID type</option>
                <option value="NIN">NIN</option>
                <option value="BVN">BVN</option>
                <option value="PASSPORT">International Passport</option>
                <option value="DRIVERS_LICENSE">Driver's Licence</option>
                <option value="VOTERS_CARD">Voter's Card</option>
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
                className="flex h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "identity"
                  ? "Submitting..."
                  : "Submit for verification"}
              </button>
            </div>
          </div>

          {/* Document upload */}
          <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-5">
            <h3 className="text-sm font-semibold text-white">
              Upload verification documents
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              JPG, PNG, WEBP or PDF up to 10 MB. Documents are private and
              visible only to authorised reviewers.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <select
                value={uploadCategory}
                onChange={(event) => setUploadCategory(event.target.value)}
                className={`${inputClass} sm:max-w-xs`}
              >
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_TYPES}
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#262626] px-5 text-sm font-medium text-zinc-300 transition hover:border-[#3B82F6]/50 hover:text-white disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <UploadCloud size={15} />
                )}
                {uploading ? "Uploading..." : "Choose file"}
              </button>
            </div>

            {documents.length > 0 && (
              <ul className="mt-4 space-y-2">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-black/40 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        size={15}
                        className="shrink-0 text-[#60A5FA]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">
                          {doc.originalFilename}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {categoryLabels[doc.category] ?? doc.category} ·{" "}
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge status={doc.status} />
                      <button
                        type="button"
                        onClick={() => handleDeleteDocument(doc.id)}
                        disabled={busy === doc.id}
                        aria-label="Delete document"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                      >
                        {busy === doc.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Property verification */}
          {properties.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-5">
              <h3 className="text-sm font-semibold text-white">
                Submit property for verification
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                Each property is reviewed independently. Approval does not
                happen automatically — an administrator must verify the
                evidence.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <select
                  value={propertyId}
                  onChange={(event) => setPropertyId(event.target.value)}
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
                  onChange={(event) => setOwnershipType(event.target.value)}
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
                {busy === "property"
                  ? "Submitting..."
                  : "Submit for review"}
              </button>
            </div>
          )}

          {status.properties.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#0F0F10] p-5">
              <h3 className="text-sm font-semibold text-white">
                Property verification requests
              </h3>
              <ul className="mt-3 space-y-2">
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
            </div>
          )}
        </>
      )}
    </div>
  );
}
