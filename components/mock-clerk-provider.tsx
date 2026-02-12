"use client";

import React, { createContext, useContext } from "react";

// Mock user for testing
const mockUser = {
  id: "user_test_123",
  firstName: "Demo",
  lastName: "User",
  fullName: "Demo User",
  email: "demo@carboncomply.com",
  imageUrl: "",
};

const mockOrganization = {
  id: "org_test_123",
  name: "Demo Manufacturing Co",
  slug: "demo-manufacturing",
  plan: "exporter",
  maxFacilities: 5,
  cbamEnabled: true,
  brsrEnabled: true,
};

const ClerkContext = createContext({
  user: mockUser,
  organization: mockOrganization,
  isLoaded: true,
  isSignedIn: true,
});

export function MockClerkProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkContext.Provider
      value={{
        user: mockUser,
        organization: mockOrganization,
        isLoaded: true,
        isSignedIn: true,
      }}
    >
      {children}
    </ClerkContext.Provider>
  );
}

export function useClerk() {
  return useContext(ClerkContext);
}

// Mock UserButton component
export function UserButton(props: { afterSignOutUrl?: string }) {
  void props;
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
        <span className="text-emerald-700 font-medium">DU</span>
      </div>
      <span className="text-sm text-slate-600">Demo User</span>
    </div>
  );
}

// Mock SignIn component
export function SignIn(props: { appearance?: unknown }) {
  void props;
  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-xl font-bold mb-4">Demo Mode</h2>
      <p className="text-slate-600 mb-4">
        Authentication is bypassed for testing. Click below to continue as demo user.
      </p>
      <a
        href="/dashboard"
        className="block w-full py-2 px-4 bg-emerald-600 text-white rounded-md text-center hover:bg-emerald-700"
      >
        Continue as Demo User
      </a>
    </div>
  );
}

// Mock SignUp component
export function SignUp(props: { appearance?: unknown }) {
  void props;
  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-xl font-bold mb-4">Demo Mode</h2>
      <p className="text-slate-600 mb-4">
        Authentication is bypassed for testing. Click below to continue as demo user.
      </p>
      <a
        href="/dashboard"
        className="block w-full py-2 px-4 bg-emerald-600 text-white rounded-md text-center hover:bg-emerald-700"
      >
        Continue as Demo User
      </a>
    </div>
  );
}

// Mock auth function
export function auth() {
  return {
    userId: mockUser.id,
    orgId: mockOrganization.id,
    sessionClaims: {},
  };
}
