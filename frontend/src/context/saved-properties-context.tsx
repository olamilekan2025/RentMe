
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/auth-context";
import { apiRequest } from "@/lib/api";

interface SavedPropertyRecord {
  _id: string;
  property: {
    _id: string;
  };
}

interface SavedPropertiesResponse {
  success: boolean;
  message: string;
  data: {
    savedProperties: SavedPropertyRecord[];
  };
}

interface SavedPropertyActionResponse {
  success: boolean;
  message: string;
  data: {
    savedProperty: {
      _id: string;
      property: string;
    };
  };
}

interface SavedPropertiesContextValue {
  savedPropertyIds: string[];
  isLoading: boolean;
  isSaved: (propertyId: string) => boolean;
  saveProperty: (propertyId: string) => Promise<void>;
  removeSavedProperty: (propertyId: string) => Promise<void>;
  refreshSavedProperties: () => Promise<void>;
}

const SavedPropertiesContext =
  createContext<SavedPropertiesContextValue | undefined>(undefined);

export function SavedPropertiesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [savedPropertyIds, setSavedPropertyIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshSavedProperties = useCallback(async () => {
    if (!user || user.role !== "USER" || !accessToken) {
      setSavedPropertyIds([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiRequest<SavedPropertiesResponse>(
        "/saved-properties"
      );

      const ids = response.data.savedProperties
        .map((item) => item.property?._id)
        .filter((id): id is string => Boolean(id));

      setSavedPropertyIds(ids);
    } finally {
      setIsLoading(false);
    }
  }, [user, accessToken]);

  useEffect(() => {
    if (authLoading) return;

    let active = true;

    async function loadSavedProperties() {
      if (!user || user.role !== "USER" || !accessToken) {
        setSavedPropertyIds([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const response = await apiRequest<SavedPropertiesResponse>(
          "/saved-properties"
        );

        if (active) {
          setSavedPropertyIds(
            response.data.savedProperties
              .map((item) => item.property?._id)
              .filter((id): id is string => Boolean(id))
          );
        }
      } catch (error) {
        console.error("Unable to load saved properties:", error);

        if (active) {
          setSavedPropertyIds([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadSavedProperties();

    return () => {
      active = false;
    };
  }, [user, accessToken, authLoading]);

  const isSaved = useCallback(
    (propertyId: string) => savedPropertyIds.includes(propertyId),
    [savedPropertyIds]
  );

  const saveProperty = useCallback(
    async (propertyId: string) => {
      if (!accessToken) {
        throw new Error("Please log in to save properties.");
      }

      await apiRequest<SavedPropertyActionResponse>(
        `/saved-properties/${propertyId}`,
        {
          method: "POST",
        }
      );

      setSavedPropertyIds((current) =>
        current.includes(propertyId)
          ? current
          : [...current, propertyId]
      );
    },
    [accessToken]
  );

  const removeSavedProperty = useCallback(
    async (propertyId: string) => {
      if (!accessToken) {
        throw new Error("Please log in to manage saved properties.");
      }

      await apiRequest<SavedPropertyActionResponse>(
        `/saved-properties/${propertyId}`,
        {
          method: "DELETE",
        }
      );

      setSavedPropertyIds((current) =>
        current.filter((id) => id !== propertyId)
      );
    },
    [accessToken]
  );

  return (
    <SavedPropertiesContext.Provider
      value={{
        savedPropertyIds,
        isLoading,
        isSaved,
        saveProperty,
        removeSavedProperty,
        refreshSavedProperties,
      }}
    >
      {children}
    </SavedPropertiesContext.Provider>
  );
}

export function useSavedProperties(): SavedPropertiesContextValue {
  const context = useContext(SavedPropertiesContext);

  if (!context) {
    throw new Error(
      "useSavedProperties must be used inside a SavedPropertiesProvider."
    );
  }

  return context;
}
