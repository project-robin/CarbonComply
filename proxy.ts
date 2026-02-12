import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/privacy",
  "/terms",
]);

// Define static assets that should be publicly accessible
const isStaticAsset = createRouteMatcher([
  "/favicon.ico",
  "/(.*)\\.(png|jpg|jpeg|gif|svg|ico|webp)",
  "/_next/(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  // Allow public routes and static assets without authentication
  if (isPublicRoute(req) || isStaticAsset(req)) {
    return;
  }

  // Protect all other routes
  await auth.protect();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
