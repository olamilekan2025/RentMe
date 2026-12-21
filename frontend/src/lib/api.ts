
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ApiRequestOptions extends RequestInit {
  accessToken?: string;
  skipAuthRefresh?: boolean;
}

interface ApiAuthHandlers {
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string>;
  onAuthFailure: () => void;
}

let authHandlers: ApiAuthHandlers | null = null;

export function configureApiAuth(handlers: ApiAuthHandlers): void {
  authHandlers = handlers;
}

export function clearApiAuth(): void {
  authHandlers = null;
}

function buildHeaders(
  headers: HeadersInit | undefined,
  accessToken: string | null,
  body?: BodyInit | null
): HeadersInit {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  return {
    // Let the browser set the multipart boundary for FormData uploads.
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : {}),
    ...headers,
  };
}

async function parseResponse<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      result?.message || "Something went wrong. Please try again.",
      response.status
    );
  }

  return result as T;
}

async function executeRequest<T>(
  endpoint: string,
  options: ApiRequestOptions,
  accessToken: string | null,
  allowAuthRefresh: boolean
): Promise<T> {
  const { accessToken: _explicitToken, headers, ...requestOptions } = options;
  delete (requestOptions as Record<string, unknown>).skipAuthRefresh;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...requestOptions,
    credentials: "include",
    headers: buildHeaders(headers, accessToken, requestOptions.body),
  });

  if (response.status === 401 && allowAuthRefresh && authHandlers) {
    try {
      const newAccessToken = await authHandlers.refreshAccessToken();
      return await executeRequest<T>(
        endpoint,
        options,
        newAccessToken,
        false
      );
    } catch {
      authHandlers.onAuthFailure();
      throw new ApiError(
        "Your session has expired. Please log in again.",
        401
      );
    }
  }

  return parseResponse<T>(response);
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const explicitAccessToken = options.accessToken ?? null;
  const accessToken = explicitAccessToken ?? authHandlers?.getAccessToken() ?? null;
  const allowAuthRefresh =
    !options.skipAuthRefresh && endpoint !== "/auth/refresh";

  return executeRequest<T>(endpoint, options, accessToken, allowAuthRefresh);
}
