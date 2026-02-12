# CI Release Gates

Phase 4 Item 2 baseline workflow: `.github/workflows/release-gates.yml`

## Gates
- Quality: `lint` + `typecheck` + full test suite
- Build + Artifact validation: production build + artifact parity tests
- E2E smoke: start production server and validate critical routes
- Security: dependency audit (`npm audit --omit=dev --audit-level=high`)

## Commands used by CI
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm run test:artifacts`
- `npm run test:e2e:smoke`
- `npm run security:audit`

## Notes
- CI uses deterministic env vars for Clerk + Convex to make build/runtime checks pass in non-production contexts.
- E2E smoke is a fast production-server health gate, not a full browser-journey test.
