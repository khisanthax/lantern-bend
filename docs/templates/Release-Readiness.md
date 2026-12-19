# Release readiness

Record requirement IDs and evidence for each check. Missing mandatory evidence stops deployment.

- [ ] Owner authorization covers this release and target.
- [ ] All requirements accounted for, mandatory acceptance criteria and tests passed, visual inventory complete, no blocking defects.
- [ ] Independent review APPROVED for exact candidate commit and artifact digest. No material changes or overwritten newer work.
- [ ] Login, sessions, permissions, saves, newer progress, migration and recovery protections verified.
- [ ] Compatible rollback version and assets verified. Record recovery rehearsal and procedure.
- [ ] Reverify Cloudflare account, project, environment, permissions, resources, bindings, routes, receipt and active version before every operation. Record sanitized result only.

Decision, version, time and evidence …

## After activation

- [ ] Verify actual hosted version, assets, live resources and routing.
- [ ] Smoke test representative features, login and session continuity and save compatibility without destructive writes.
- [ ] Inspect errors and regressions. Record outcome, evidence and unverified checks.
- [ ] For critical regression, contain and restore verified compatible version while protecting newer data. Repeat live checks and log outcome.
