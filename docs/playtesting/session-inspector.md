# Development session inspector

1. Authenticated player can request one short-lived support code in Account. No polling, history or device tracking. Test expiry, repeat requests and revocation.
2. Only the protected owner operator may resolve a code. Test anonymous, manager, altered, expired and cross-target requests. No credentials in responses or URLs.
3. Compare authenticated player, overhead name and shared player projection. Distinguish reported context from verified session facts. Check solo, shared, mismatch and unavailable states.
4. Verify read-only SQL, unchanged cookies, sessions, saves and memberships. Exercise disposable browser flow and regression suites.
5. Independent review and deployment gates. No live activation without specific authority.

## Operating boundary

The player opens Menu → Account → Support Code. Share the code privately with the owner. No logout, reload, world change or save is required. Opening Account alone does not create a report. Refreshing the code updates the reported observations without extending the original five-minute window. Directory eviction can end it early. A new request after expiry generates another code. Codes cannot log in, approve devices, grant membership or retrieve information by themselves.

From the trusted owner's Windows profile, run `powershell.exe -NoProfile -File .\tools\inspect-session.ps1` from the reviewed checkout and enter the code at the prompt. Use a private terminal without recording. Do not log or publish the code or output. The fixed development-only request signs the host, code and timestamp using the already protected local development key. No login cookie or Cloudflare API token is sent. No manager, shared-world owner or ordinary player has inspection rights by virtue of their role. Access to the protected operator profile is the owner trust boundary. Do not distribute this profile.

The directory verifies an active, unexpired session on each lookup and returns the current public character name, sign-in method, managed status and sign-in time. A password login name is private and can differ from the character name. Mode, visible label comparison and shared projection comparison describe the requesting client's report, not proof of a person's identity, ownership of a device, save contents or current online presence. A previously rejected room identity can flag a mismatch even after resynchronization. A changed browser session is denied rather than attributed to another player. A matching report can still mean someone is using a remembered parent login. No device histories, IP reports, session lists, extra database tables, background requests or persistent support records.

## Test evidence

- S1–2 TESTED. Disposable Google and managed accounts, stale and unsigned requests, altered target, code lifetime, revoked session, no cookies and unchanged SQLite total changes. Legacy creation occurs before switching to players mode. Verify mode denies reports.
- S3 TESTED. Six identity replacement/removal variants rejected before mutation. Legitimate patches still apply. Browser fixture uses players mode. The earlier transitional fixture returned 404 by design.
- S4 TESTED locally. Chrome and Windows WebKit Account button, signed resolution and logout. Chrome also played protected intro. WebKit opening run hit a disabled play control after a media error. Separate inspector run used existing skip fixture. Physical devices and real sign-in providers remain unverified.
- S5 IN PROGRESS. Independent reviewer requested pre-mutation validation, browser fixture correction and explicit client-reported labeling. See progress record for retest, review, activation and rollback status.
