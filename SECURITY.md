# Security Checklist for CarbonComply

## ✅ Completed

### 1. Environment Variables Secured
- [x] Added `.env.local` to `.gitignore`
- [x] Removed secrets from git history
- [x] Added environment variable validation in `lib/env.ts`

### 2. Secrets Rotation Required
⚠️ **ACTION REQUIRED**: The following secrets were exposed and must be rotated:

1. **Clerk Secret Key**
   - Go to: https://dashboard.clerk.com
   - Navigate to your project → API Keys
   - Rotate the secret key
   - Update `CLERK_SECRET_KEY` in your deployment environment

2. **Groq API Key** (if using AI features)
   - Go to: https://console.groq.com
   - Navigate to API Keys
   - Revoke the old key and create a new one
   - Update `GROQ_API_KEY` in your deployment environment

## 🔴 Critical Security Tasks Remaining

### 1. Error Boundaries
- [ ] Add `error.tsx` to each route segment
- [ ] Add global error boundary
- [ ] Prevent stack traces from leaking to users

### 2. Rate Limiting
- [ ] Implement rate limiting on API routes
- [ ] Add rate limiting on authentication endpoints
- [ ] Consider using Upstash Redis or similar

### 3. GDPR Compliance
- [ ] Create `/privacy` page with privacy policy
- [ ] Create `/terms` page with terms of service
- [ ] Add cookie consent banner
- [ ] Implement data export/deletion functionality

### 4. Additional Security Measures
- [ ] Enable Content Security Policy (CSP) headers
- [ ] Add security headers (HSTS, X-Frame-Options, etc.)
- [ ] Implement audit logging for sensitive operations
- [ ] Add input sanitization for all user inputs
- [ ] Enable CORS properly for API routes

## Security Best Practices

### Environment Variables
```bash
# Never commit these files
.env.local
.env*.local

# Always use placeholder values in examples
CLERK_SECRET_KEY=sk_live_REPLACE_WITH_YOUR_KEY
```

### Authentication
- Always verify user authentication in Convex functions using `ctx.auth.getUserIdentity()`
- Check organization membership before returning data
- Use Row-Level Security (RLS) patterns in database queries

### Data Access
- Never return sensitive data to unauthorized users
- Validate all input parameters
- Use parameterized queries to prevent injection

### File Uploads
- Validate file types and sizes
- Scan uploads for malware
- Store files in isolated storage (R2/S3)
- Never execute uploaded files

## Security Contacts

If you discover a security vulnerability, please report it to:
- Email: security@carboncomply.com
- Do not create public issues for security problems
