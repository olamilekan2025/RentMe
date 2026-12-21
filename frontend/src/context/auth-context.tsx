
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  apiRequest,
  configureApiAuth,
  clearApiAuth,
} from "@/lib/api";

export type UserRole =
  | "SUPER_ADMIN"
  | "LANDLORD"
  | "AGENT"
  | "USER";

export type AccountStatus =
  | "ACTIVE"
  | "PENDING"
  | "REJECTED"
  | "SUSPENDED";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: AccountStatus;
}

interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
    accessToken: string;
  };
}

export interface ApplicationDeclarations {
  items: string[];
  policyVersion: string;
}

export interface LandlordApplicationInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  residentialAddress?: string;
  lga?: string;
  propertyOwnership: string;
  ownershipType?:
    | "OWNER"
    | "PROPERTY_MANAGER"
    | "COMPANY_REPRESENTATIVE"
    | "OTHER";
  state: string;
  town: string;
  idType?: string;
  ownerFullName?: string;
  ownerContact?: string;
  companyName?: string;
  companyRegistration?: string;
  position?: string;
  otherExplanation?: string;
  initialProperty?: {
    title: string;
    address: string;
    town: string;
    lga?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    declarationAccepted: boolean;
  };
  declarations?: ApplicationDeclarations;
}

export interface AgentApplicationInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  residentialAddress?: string;
  lga?: string;
  agencyName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  agencyRegistration?: string;
  professionalAssociation?: string;
  operatingLocation: string;
  yearsOfExperience: number;
  specialization: string;
  languages: string[];
  biography: string;
  idType?: string;
  declarations?: ApplicationDeclarations;
}

interface ApplicationResponse {
  success: boolean;
  message: string;
  data: {
    application: {
      id: string;
      fullName: string;
      email: string;
      role: "LANDLORD" | "AGENT";
      status: AccountStatus;
    };
  };
}

interface MessageResponse {
  success: boolean;
  message: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  submitLandlordApplication: (
    input: LandlordApplicationInput
  ) => Promise<ApplicationResponse>;
  submitAgentApplication: (
    input: AgentApplicationInput
  ) => Promise<ApplicationResponse>;
  forgotPassword: (email: string) => Promise<MessageResponse>;
  resetPassword: (
    token: string,
    password: string
  ) => Promise<MessageResponse>;
  verifyEmail: (token: string) => Promise<MessageResponse>;
  resendVerification: (email: string) => Promise<MessageResponse>;
  logout: () => Promise<void>;
}

interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

// Share one refresh request between simultaneous callers.
let refreshPromise: Promise<AuthResponse> | null = null;

function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    refreshPromise = apiRequest<AuthResponse>("/auth/refresh", {
      method: "POST",
      skipAuthRefresh: true,
    }).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const accessTokenRef = useRef<string | null>(null);

  const clearAuthState = useCallback(() => {
    accessTokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  const setAuthState = useCallback((response: AuthResponse) => {
    accessTokenRef.current = response.data.accessToken;
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
  }, []);

  const refreshAccessToken = useCallback(async (): Promise<string> => {
    const response = await refreshSession();
    setAuthState(response);
    return response.data.accessToken;
  }, [setAuthState]);

  useEffect(() => {
    configureApiAuth({
      getAccessToken: () => accessTokenRef.current,
      refreshAccessToken,
      onAuthFailure: clearAuthState,
    });

    return () => {
      clearApiAuth();
    };
  }, [clearAuthState, refreshAccessToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        skipAuthRefresh: true,
      });

      setAuthState(response);
      return response.data.user;
    },
    [setAuthState]
  );

  const register = useCallback(async (input: RegisterInput) => {
    const response = await apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
      skipAuthRefresh: true,
    });

    setAuthState(response);
    return response.data.user;
  }, [setAuthState]);

  const submitLandlordApplication = useCallback(
    async (input: LandlordApplicationInput) => {
      return apiRequest<ApplicationResponse>("/auth/register/landlord", {
        method: "POST",
        body: JSON.stringify(input),
        skipAuthRefresh: true,
      });
    },
    []
  );

  const submitAgentApplication = useCallback(
    async (input: AgentApplicationInput) => {
      return apiRequest<ApplicationResponse>("/auth/register/agent", {
        method: "POST",
        body: JSON.stringify(input),
        skipAuthRefresh: true,
      });
    },
    []
  );

  const forgotPassword = useCallback(async (email: string) => {
    return apiRequest<MessageResponse>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
      skipAuthRefresh: true,
    });
  }, []);

  const resetPassword = useCallback(
    async (token: string, password: string) => {
      return apiRequest<MessageResponse>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
        skipAuthRefresh: true,
      });
    },
    []
  );

  const verifyEmail = useCallback(async (token: string) => {
    return apiRequest<MessageResponse>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
      skipAuthRefresh: true,
    });
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    return apiRequest<MessageResponse>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
      skipAuthRefresh: true,
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        skipAuthRefresh: true,
      });
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const response = await refreshSession();

        if (active) {
          setAuthState(response);
        }
      } catch {
        if (active) {
          clearAuthState();
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, [clearAuthState, setAuthState]);

  const value: AuthContextValue = {
    user,
    accessToken,
    isAuthenticated: Boolean(user && accessToken),
    isLoading,
    login,
    register,
    submitLandlordApplication,
    submitAgentApplication,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
