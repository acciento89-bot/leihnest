# Dependency security release review — 2026-12-25
The existing CI critical production audit gate (unchanged) stopped the design draft PR 14 before the test job. Baseline audit on the legal-review source had 18 report entries (1 low, 3 moderate, 8 high, 6 critical). The public advisory ranges and published packages were inspected before choosing explicit versions.

## Direct runtime
- Next.js 16.3.5 → 16.4.5 (same major). The RCE advisories fixed in 16.4.1 were not sufficient because the audit also reported cache/image/API advisories through 16.4.4. Sources: https://github.com/advisories/GHSA-2464-fhr4-w9xw, https://github.com/advisories/GHSA-673q-mjm6-r5xr, https://github.com/advisories/GHSA-rhh4-g77r-r9qj.
- Better Auth 1.7.5 → 1.7.16 (same minor) because of multiple affected authentication packages, including https://github.com/advisories/GHSA-q747-mqgr-4gh7. Actual deployability must be verified via login/session/access flows; no proof of exploit on the existing deployment is asserted.
- Sharp 0.35.4 → 0.35.5, per https://github.com/advisories/GHSA-wq5f-xc86-pv6w.
- Zod 4.6.5 → 4.6.6, per https://github.com/advisories/GHSA-mrhx-c7xc-m3w5.
- Prisma packages 7.10.0 → 7.10.1; unchanged schema and migrations in this security-only commit. Config dependency deepmerge-ts is upgraded by upstream 7.10.1. Same-major targeted transitive overrides address effect, MySQL CLI dependency (not the LeihNest PostgreSQL adapter), cross-spawn, fast-uri, source-map-js and semver 7 (semver 6 remains on its original major). Prisma's CLI/migrator and test tooling are not the public Next application HTTP handlers.

## Test-only toolchain
Vitest 3.2.7 → 4.1.12 is the minimum tested major addressing the Vitest/mock advisory while removing the affected Tinypool dependency; 5.x suggested by audit force is unnecessary. Explicitly pin Vite to 7.3.8 within its existing major. Vitest supports Node 22, and Better Auth's optional peer accepts Vitest 4. Sources: https://github.com/advisories/GHSA-82fw-gwwq-j7x9, https://github.com/advisories/GHSA-qxg6-89mg-rqv8, https://github.com/advisories/GHSA-5gmw-xhrv-c9v3, https://github.com/advisories/GHSA-85c8-ppgw-ccpr, https://github.com/advisories/GHSA-p4f5-76q4-ffq7. This is a dev/test change motivated by actual audit findings, not a gratuitous major runtime migration.

The additional full audit initially identified only seven moderate dev-only entries rooted in TypeScript ESLint/minimatch. Upstream TypeScript ESLint 8.73.0 retains TypeScript 5.9 compatibility and uses minimatch 11; pin the latter to 11.0.10, addressing https://github.com/advisories/GHSA-g3hv-75wg-m249, https://github.com/advisories/GHSA-c859-jr93-m5j4 and https://github.com/advisories/GHSA-3924-r96c-gp9w. No major runtime migration.

## Verification
- New lock passes exact CI command `npm audit --omit=dev --audit-level=critical`: zero known vulnerabilities at check time. The additional full gate `npm audit --audit-level=low` also reports zero.
- 152 tests across 41 test files passed on Node 26 and Node 22 using a synthetic PostgreSQL database. Lint, typecheck, Next production build and compose-file comparison verified. Actual HTTP synthetic signup, session, five protected routes and a withdrawal with loopback SMTP acknowledgement succeeded on Next 16.4.5 / Node 22.24.0.
- No production endpoints, databases, Stripe credentials, or real mail used; no deployment branch update. Docker build and Linux GitHub CI must pass after isolated review branch publication because no Docker executable is available in this Mac workspace.
- Audit is a point-in-time known-advisory check, not a security guarantee. Confirm locked patch status, fresh CI and exact deployment source before release.
