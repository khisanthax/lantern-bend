# Development log

Append entries in chronological order. Record observed outcomes separately from plans. Keep private identifiers and raw evidence outside Git.

## 2026-12-18 · Foundation

- Started a clean repository for project setup. Reviewed the original design package and retained it privately. Imported a sanitized brief, seven data files and descriptions of six visual references.
- Reviewed approved account, recovery, managed access, multiplayer and storage behavior read-only. Documented the contract, the proposed real-time extension and the separation between simulation and presentation.
- Created the dedicated Cloudflare account under the existing login. Verified distinct membership and administrator role. Confirmed the dedicated Workers subdomain and two distinct D1 databases in the dashboard. Billing listed only Workers Free. No application, routes or migrations were deployed.
- Generated private configurations for both environments and verified four distinct local keys protected for the current operating-system user. The existing CLI credential could confirm membership but lacked resource access. Used the authenticated dashboard for resource management. No existing credential or external project was changed.
- Outstanding work includes the private family preview, followed by project-scoped API access before automated cloud operations, provider setup and private online acceptance. No gameplay, provider login or production deployment is claimed.

### Pre-publication checks

- All 11 checks passed with Node.js 24 using `node --test`. Offline fixtures covered wrong accounts, revoked access, cross-environment bindings and unintended routes. Verified both private configurations against Wrangler 4.169.0's schema. Compared all seven reference data files byte for byte with their originals.
- Scanned the working files with Gitleaks 8.30.1. No findings. Review the staged tree, metadata and history separately before publication.

### Public repository verification

- Confirmed owner administration, public visibility, main as default and no license. Cloned anonymously over HTTPS without a credential helper. Git integrity checks passed. All 28 files matched the reviewed checkout and all 11 initial tests passed in the clone.
- Verified the original archive still matched all 14 extracted files. Preserved the CSV line endings. Checked the staged file list, project-only commit metadata, private identifier exclusions and public history. Gitleaks reported no findings.

### Dedicated operator access

- Resolved the initial CLI limitation with a separate configuration directory and a project-only Wrangler profile. The first login lacked the native Windows keyring dependency. Installed the pinned dependency in the isolated directory, repeated the same account selection and confirmed the stored login works. Verified the previous default login retained its original scope.
- Added a rejection test for credentials spanning multiple accounts. All 12 checks passed with `node --test`. Ran `node infrastructure/check.mjs profile development` and `node infrastructure/check.mjs profile production` against the live account. Both verified one accessible account, the namespace and the expected D1 name and identifier. The Worker list was empty.
- The foundation is ready for milestone A. No active setup blocker remains. Next work is the private local preview. Hosted identity, server secrets, room bindings, migrations, backup recovery testing and release approval remain future work. Reverting the verification helper has no cloud or save effect. Keep infrastructure in place.

## 2026-12-18 · Milestone A visual references

- The owner approved publishing reviewed copies on the separate public `codex/visual-handoff` branch. Added the [reference gallery, ZIPs and both prompt versions](docs/visuals/README.md), the [combined task](docs/visuals/CODEX.md) and the playtest brief. The Google sign-in proposal stays in a separate ZIP. Excluded private originals, the tablet photograph, the QR code and all player data.
- The first two visual packages exceeded the upload transport limit. Repacked the illustrations as lossless WebP and included a smaller copy of the full motion study. Compared decoded pixels with the source PNGs. The original six illustrations and full-size animated concept are also in the art folder.
- All 12 foundation checks passed with Node 24 and `node --test`. Verified ZIP integrity, working document links, file lists, media metadata and staged changes. The Google access patch passed `git apply --check` against a clean preview worktree at 11c3146. No patch was applied.
- This documentation branch contains no game implementation changes. Visual parity, live gameplay and physical iPad performance still require testing on a playable branch. Use the parent revision to view the prior documentation. No saves, provider settings, live services or production files changed.
