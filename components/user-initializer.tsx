"use client";

import { useEffect, useRef, useState } from "react";
import { api, useConvexAuth, useMutation, useQuery } from "@/components/convex-provider";
import { Loader2 } from "lucide-react";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

export function UserInitializer({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const [initError, setInitError] = useState<string | null>(null);
  const initRequested = useRef(false);

  // Query to check if user exists in Convex
  const org = useQuery(api.organizations.getCurrent, isAuthenticated ? {} : "skip");

  // Mutation to create user/org if needed
  const getOrCreateCurrent = useMutation(api.organizations.getOrCreateCurrent);

  useEffect(() => {
    // If authenticated but no org in Convex, create the user/org
    if (isAuthenticated && org === null && !initRequested.current) {
      initRequested.current = true;
      getOrCreateCurrent({})
        .catch((error: unknown) => {
          console.error("Failed to initialize user:", error);
          setInitError(getUserFacingErrorMessage(error, "Failed to initialize account."));
          initRequested.current = false;
        });
    }
  }, [isAuthenticated, org, getOrCreateCurrent]);

  // Show loading state while auth is initializing or user is being created
  if (isAuthLoading || (isAuthenticated && org === null && !initError)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-slate-600">Setting up your account...</p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-red-600">{initError}</p>
          <button
            type="button"
            className="px-4 py-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
