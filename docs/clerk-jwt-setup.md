# Clerk JWT Template Setup for Convex Authentication

## Problem
Convex mutations fail with "Not authenticated" error even though Clerk login succeeds. This happens because the Clerk JWT template required by Convex is missing or misconfigured.

## Root Cause
The `ConvexProviderWithClerk` component from `convex/react-clerk` automatically requests JWT tokens using a template named `"convex"`. If this template doesn't exist in your Clerk Dashboard, the token won't contain the claims that Convex needs to verify the user's identity.

## Solution: Create the JWT Template in Clerk Dashboard

### Step 1: Navigate to Clerk Dashboard
1. Go to [Clerk Dashboard](https://dashboard.clerk.com/)
2. Select your application (e.g., "CarbonComply")
3. Go to **JWT Templates** in the left sidebar

### Step 2: Create New Template
1. Click **+ New template**
2. Enter the following details:
   - **Name**: `convex` (must be exactly "convex")
   - **Token expiration**: Leave default or set to 60 seconds

### Step 3: Configure Template Claims
The template should include these claims:

```json
{
  "aud": "convex",
  "sub": "{{user.id}}",
  "email": "{{user.primary_email_address}}",
  "name": "{{user.first_name}} {{user.last_name}}",
  "iss": "{{issuer}}",
  "iat": {{issued_at}},
  "exp": {{expiration}}
}
```

### Step 4: Save and Test
1. Click **Save**
2. Test by logging into your application and creating a facility

## Environment Variables Required

### Frontend (.env.local)
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
```

### Convex Backend (set via `npx convex env set`)
```env
CLERK_JWT_ISSUER_DOMAIN=https://your-app.clerk.accounts.dev
CLERK_JWT_AUDIENCE=convex
```

## Verification
To verify the setup is working:
1. Open browser DevTools → Network tab
2. Login to the application
3. Look for requests to Convex
4. Check that mutations succeed without "Not authenticated" errors

## Common Issues

### Issue: "Not authenticated" on mutations
- **Cause**: JWT template missing or named incorrectly
- **Fix**: Ensure template is named exactly "convex"

### Issue: Token validation fails
- **Cause**: CLERK_JWT_ISSUER_DOMAIN doesn't match the issuer in the token
- **Fix**: Check that the domain in Convex env matches your Clerk app's domain

### Issue: User not found after auth
- **Cause**: User not synced to Convex database
- **Fix**: The `UserInitializer` component should handle this automatically
