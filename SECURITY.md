# Security

## Status and limits

At the initial public release, the production dependency audit reported **0 known advisories**. The automated application test suite is also run before release. These checks did not identify a known vulnerability, but they cannot prove that the app has zero vulnerabilities. The project has not received a formal third-party penetration test, and undiscovered flaws may exist.

The audit checks published npm advisories only. It does not prove that dependencies, Sony's services, or the user's computer are free of security issues.

## Local-only design

The app's Node.js service binds to `127.0.0.1` on the same computer. It is not a hosted web service and is not designed to be exposed to a local network or the public internet. Do not deploy it to a server or change its bind address without understanding the security consequences.

Loopback binding is not a security boundary against malware or other programs already running under the same Windows user. The local API has no separate login for those programs. Use the app only on a computer you trust and stop it when you are finished.

## Protect your account

The NPSSO value is a sensitive bearer credential and should be treated like a password.

- Enter your PlayStation email, password, and one-time code only on Sony's official website.
- Paste only the NPSSO value into plaTime. Never share it or put it in screenshots, logs, public issues, or commits.
- The app sends the value to its local service, which exchanges it with Sony over HTTPS. Session credentials and account data remain in process memory while the app runs; they are not written to app files or browser storage.
- If you believe a token was exposed, sign out of PlayStation and revoke active sessions using Sony's account controls.

You are responsible for protecting your computer, account, and tokens. Use this software at your own risk.

## Dependencies and upstream service

plaTime uses the community-maintained [`psn-api`](https://github.com/achievements-app/psn-api) package and undocumented Sony endpoints. Sony can change access, returned data, or rate limits. Review code and dependency updates before running a new version.

## Report a vulnerability

Please do not disclose a vulnerability or account data in a public issue. Use GitHub's private vulnerability reporting feature for this repository when available. Otherwise, contact the repository owner privately through GitHub. Include the affected version, impact, and safe reproduction steps. Remove tokens, account identifiers, and private game-history data from the report.
