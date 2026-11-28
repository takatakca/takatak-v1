# TAKATAK — Google Antigravity Remote Control
Signed GPT-6.2 @ ChatGPT · 2026-11-28

## Status
The admin AI Control Center provides a fixed external link to Google's official dashboard. This is a launcher, not OAuth, SSO, a provider API, a connection check or an agent execution bridge. Google sign-in is separate. No TAKATAK customer data or tokens are passed, and no billing, migrations, Coolify changes or host installation are performed by this PR.

## Recommended architecture
Use a dedicated development VM or isolated host, not the production Coolify host or a privileged container. A non-root developer identity must have no sudo, Docker socket, production database access, production environment files, deploy keys or cloud administration credentials. Only authorize selected repositories and narrow GitHub permissions for branch/PR work. Enforce protected main and review approvals. Keep agent command confirmations on. Do not import broad credential stores or MCP integrations without specific review. Use a restricted egress policy consistent with Google's documented requirements. No inbound public shell endpoint is needed.

## Operator procedure (not yet executed)
1. Provision or identify an isolated development host. Review official CLI requirements and installer before running it. As the dedicated unprivileged user:
   ```sh
   curl -fsSL https://antigravity.google/cli/install.sh -o antigravity-install.sh
   # Review the downloaded installer, then:
   bash antigravity-install.sh
   export PATH="$HOME/.local/bin:$PATH"
   agy --version
   agy
   ```
2. Complete Google authentication interactively, on an authorized account. Do not place tokens in GitHub, TAKATAK, chat or production environment variables.
3. Clone only approved code, e.g. public TAKATAK V1, into the restricted workspace; grant branch-write access separately only if needed. Read AGENTS.md, WORKLOG.md and the agent board before taking work.
4. Start and inspect the remote daemon as that same unprivileged user:
   ```sh
   agy remote-control start --name TAKATAK-DEV
   agy remote-control status
   ```
5. On the Galaxy S25 open Chrome, then https://antigravity.google.com/ and sign in with the same Google account. Select TAKATAK-DEV. Optionally add the web application to the home screen. The Play Store application is for Googlebook OS rather than ordinary phones.
6. Run a read-only repository inspection; verify user confirmations, then create a harmless branch and draft PR only after approval. Validate reboot persistence on the isolated machine; do not assume it from installation alone.
7. To revoke remote access: `agy remote-control stop`; verify instance disappears, revoke Google/GitHub grants where appropriate, and remove local credentials according to provider instructions.

## Alternative: Google-managed Remote Agents
For eligible personal Google AI Pro/Ultra accounts (gradual rollout), the official dashboard can create a Remote Project connected to selected GitHub repos without hosting a daemon. Confirm account eligibility, provider costs and repository permissions before connecting. Do not connect entire organization, private Drive content or client records by default. Google-managed remote agents are distinct from remote control of a user-owned host.

## Acceptance checklist
- [ ] Exact PR CI and existing admin permission regression checks pass.
- [ ] Authorized admin can open launcher in FR/EN, including from S25; signed-out and ordinary users cannot access admin screen.
- [ ] Isolated host authenticated and remote status verified (or eligible cloud project verified).
- [ ] Read-only repo inspection from phone succeeds.
- [ ] Human-approved branch/PR flow tested; no direct main/production mutation.
- [ ] Stop/revocation verified, costs reviewed, owner-approved activation and actual served SHA recorded.

## Official sources
- https://antigravity.google/docs/getting-started?tab=cli
- https://antigravity.google/docs/remote-control/
- https://antigravity.google/docs/remote-agents/
