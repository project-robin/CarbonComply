import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security-headers.mjs";

const nextConfig: NextConfig = {
  // TypeScript and ESLint checks enabled for production builds
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
