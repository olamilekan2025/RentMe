
export interface IdentitySubmissionInput {
  userId: string;
  fullName: string;
  idType: string;
}

export interface IdentitySubmissionResult {
  provider: string;
  providerReference?: string;
  status: "PENDING" | "UNDER_REVIEW";
  failureReason?: string;
}

export interface IdentityVerificationProvider {
  name: string;
  isConfigured(): boolean;
  submitVerification(
    input: IdentitySubmissionInput
  ): Promise<IdentitySubmissionResult>;
}

// Smile Identity adapter. Real verification requires partner credentials
// (SMILE_IDENTITY_PARTNER_ID / SMILE_IDENTITY_API_KEY). Until those are
// configured the provider reports itself as unconfigured and submissions
// fall back to manual admin review — results are never fabricated.
class SmileIdentityProvider implements IdentityVerificationProvider {
  readonly name = "smile_identity";

  isConfigured(): boolean {
    return Boolean(
      process.env.SMILE_IDENTITY_PARTNER_ID &&
        process.env.SMILE_IDENTITY_API_KEY
    );
  }

  async submitVerification(
    input: IdentitySubmissionInput
  ): Promise<IdentitySubmissionResult> {
    if (!this.isConfigured()) {
      return {
        provider: this.name,
        status: "PENDING",
      };
    }

    const endpoint =
      process.env.SMILE_IDENTITY_API_URL ||
      "https://api.smileidentity.com/v1/job";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          partner_id: process.env.SMILE_IDENTITY_PARTNER_ID,
          api_key: process.env.SMILE_IDENTITY_API_KEY,
          job_type: "basic_kyc",
          user_id: input.userId,
          id_type: input.idType,
          // Personal data required by the provider is submitted here in a
          // real integration. Do not log request or response bodies.
        }),
      });

      if (!response.ok) {
        return {
          provider: this.name,
          status: "PENDING",
          failureReason:
            "Provider request failed; queued for manual review.",
        };
      }

      const payload = (await response.json().catch(() => null)) as {
        job_id?: string;
      } | null;

      return {
        provider: this.name,
        providerReference: payload?.job_id,
        status: "UNDER_REVIEW",
      };
    } catch {
      return {
        provider: this.name,
        status: "PENDING",
        failureReason:
          "Provider unreachable; queued for manual review.",
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

// Manual review provider: always used when no automated provider is
// configured. Marks the submission PENDING for a Super Admin decision.
class ManualReviewProvider implements IdentityVerificationProvider {
  readonly name = "manual_review";

  isConfigured(): boolean {
    return true;
  }

  async submitVerification(): Promise<IdentitySubmissionResult> {
    return {
      provider: this.name,
      status: "PENDING",
    };
  }
}

export function getIdentityVerificationProvider(): IdentityVerificationProvider {
  const provider = new SmileIdentityProvider();

  if (provider.isConfigured()) {
    return provider;
  }

  return new ManualReviewProvider();
}
