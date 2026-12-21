
"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/context/auth-context";
import { SavedPropertiesProvider } from "@/context/saved-properties-context";

export default function Providers({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthProvider>
      <SavedPropertiesProvider>
        {children}
      </SavedPropertiesProvider>
    </AuthProvider>
  );
}
