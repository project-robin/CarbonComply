import type { Metadata } from "next";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ConvexClientProvider } from "@/components/convex-provider";
import { ToastProvider } from "@/components/ui/toast";
import { assertEnvIsValid } from "@/lib/env";

assertEnvIsValid();

export const metadata: Metadata = {
  title: "CarbonComply - Carbon Compliance for Indian Exporters",
  description: "CBAM compliance and carbon footprint management for Indian manufacturing exporters, with BRSR support on the roadmap.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className="font-sans antialiased">
          <ConvexClientProvider>
            {children}
            <ToastProvider />
          </ConvexClientProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
