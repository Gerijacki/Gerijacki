<!--
  README.md is generated from README.tpl.md — edit the template, never the output.

  Prose outside the gen: markers is hand-written and is never touched. Each start/end
  marker pair is overwritten on every build; run `npm run generate` after editing, or
  let the scheduled workflow do it. Adding a marker pair without a matching section in
  src/build.ts (or the reverse) fails the build rather than shipping a blank hole.
-->

<!-- gen:header:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/terminal-dark.svg?v=a551ba52">
  <img alt="Gerijacki — whoami" src="assets/terminal-light.svg?v=a551ba52" width="100%">
</picture>
<!-- gen:header:end -->

<!-- gen:snapshot:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/stats-dark.svg?v=610af0bd">
  <img alt="Profile snapshot" src="assets/stats-light.svg?v=610af0bd" width="100%">
</picture>
<!-- gen:snapshot:end -->

**Backend engineer moving into application security and AI/LLM security.** I build secure APIs and RAG pipelines for a living, and in my own time I write the tools that audit them: a scanner for MCP servers, a Tor kill switch, a containerised SOC.

### whoami

```json
{
  "name": "Gerard Loriz",
  "role": "Software Engineer · Backend",
  "based": "Barcelona, ES",
  "studying": "Cybersecurity degree @ ENTI",
  "focus": ["application security", "LLM & MCP security", "RAG pipelines", "secure APIs"],
  "domains": ["Backend", "DevOps", "AI", "Cybersecurity"],
  "principles": ["secure by design", "ship · measure · harden"],
  "mindset": "builder's discipline, attacker's perspective"
}
```

### currently building

<!-- gen:focus:start -->
- **[WhereAreMyTokens](https://github.com/Gerijacki/WhereAreMyTokens)** `Python` — Self-hosted analytics for Claude Code subscriptions: see where your tokens go, what they'd cost on the API, and what to automate to spend less. · latest `v0.4.0`

<sub>464 commits · 100 pull requests · 1 review · 3 issues · 16 repositories created, last 12 months.</sub>
<!-- gen:focus:end -->

### selected work

<!-- gen:projects:start -->
| Project | What it is | Language | Topics |
| :-- | :-- | :-- | :-- |
| **[mcp-guard](https://github.com/Gerijacki/mcp-guard)** | Static security scanner for MCP (Model Context Protocol) servers written in Python, TypeScript, and Go | Go | `CLI` `Static Analysis` `SARIF` `GitHub Actions` |
| **[AnonVeil](https://github.com/Gerijacki/anonveil)** | A system-wide Tor kill switch for Arch and Debian: redirects every outbound TCP connection and DNS query through Tor via nftables, and fails closed… | Rust | `CLI` `nftables` `Tor` `DNS Leak Protection` |
| **[SOC — Security Operations Center](https://github.com/Gerijacki/soc)** | Containerized Security Operations Center pipeline: simulates attack scenarios (SSH brute force, suspicious commands, anomalous logins), runs… | Python | `FastAPI` `Docker Compose` `Elasticsearch` `Kibana` |
| **[WhereAreMyTokens](https://github.com/Gerijacki/WhereAreMyTokens)** ⭐ 5 | Self-hosted analytics for Claude Code subscriptions: see where your tokens go, what they would cost on the API, and what to automate to spend less | Python | `FastAPI` `React` `Docker` `OpenTelemetry` |
| **[CredWeaver](https://github.com/Gerijacki/credweaver)** | CredWeaver is a fast, profile-driven credential wordlist generator built for authorized penetration testing, CTF competitions, and security research | Python | `CLI` `Typer` `Jinja2` `Pydantic` |
| **[Rans](https://github.com/Gerijacki/rans)** | CLI tool for authenticated file and directory encryption using AES-256-GCM (NIST SP 800-38D) | Go | `AES-256-GCM` `Cryptography` `CLI` |
| **[C2 Command & Control Platform](https://github.com/Gerijacki/C2)** | An educational Command & Control (C2) platform built to explore distributed architectures and real-time agent management | PHP | `Laravel` `Vue.js` `Inertia.js` `Tailwind CSS` |
| **[Thermal Print Service](https://github.com/Gerijacki/printer)** | A self-hosted HTTP print server and web dashboard for 80 mm ESC/POS thermal receipt printers | Python | `FastAPI` `Docker` `ESC/POS` `SQLite` |
<!-- gen:projects:end -->

### open source

<!-- gen:opensource:start -->
**19 merged pull requests** across 5 upstream projects.

| Project | What it is | Language | Merged PRs |
| :-- | :-- | :-- | --: |
| **[pi-hole/pi-hole](https://github.com/pi-hole/pi-hole)** | Network-wide ad and tracker blocking via a DNS sinkhole, running on a Raspberry Pi or any Linux machine | Shell | 7 |
| **[OpenNHP/opennhp](https://github.com/OpenNHP/opennhp)** | Lightweight, cryptography-powered zero-trust toolkit — the reference implementation of the CSA… | Go | 6 |
| **[projectdiscovery/subfinder](https://github.com/projectdiscovery/subfinder)** | Fast passive subdomain enumeration tool, widely used by penetration testers and bug bounty hunters | Go | 3 |
| **[onionshare/onionshare](https://github.com/onionshare/onionshare)** | Securely and anonymously share files, host websites, and chat with friends using the Tor network | Python | 2 |
| **[flipperdevices/flipper-application-catalog](https://github.com/flipperdevices/flipper-application-catalog)** | Official catalog of community-developed apps for the Flipper Zero multi-tool device | YAML | 1 |
<!-- gen:opensource:end -->

### stack

<!-- gen:stack:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/stack-dark.svg?v=7fc70517">
  <img alt="Tools and technologies" src="assets/stack-light.svg?v=7fc70517" width="100%">
</picture>
<!-- gen:stack:end -->

### the numbers

<!-- gen:activity:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/activity-dark.svg?v=c40570c7">
  <img alt="Contribution activity, last 12 months" src="assets/activity-light.svg?v=c40570c7" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/heatmap-dark.svg?v=1f58e4a6">
  <img alt="Commit calendar, last 12 months" src="assets/heatmap-light.svg?v=1f58e4a6" width="100%">
</picture>
<!-- gen:activity:end -->

<!-- gen:languages:start -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/languages-dark.svg?v=60b99017">
  <img alt="Language mix across owned repositories" src="assets/languages-light.svg?v=60b99017" width="100%">
</picture>
<!-- gen:languages:end -->

### what I do

- **`⟢ Application security`** — code review for injection, broken authorisation and leaked secrets; hardening with CSP, rate limiting and strict input validation.
- **`⟢ AI & LLM security`** — static analysis of MCP servers ([mcp-guard](https://github.com/Gerijacki/mcp-guard)), prompt-injection and tool-poisoning detection, RAG with embeddings and vector search.
- **`⟢ Backend`** — REST APIs, auth (OAuth, JWT), relational, NoSQL and vector databases, built to scale.
- **`⟢ DevOps`** — Docker, CI/CD with GitHub Actions, automation on Linux.

<details>
<summary><b>Experience &amp; education</b></summary>

<br>

- **Software Engineer — FarmaOffice** (Granollers) · 2024 → now. Web apps and REST APIs, RAG pipelines, relational / NoSQL / vector databases, semantic retrieval.
- **IT Technician — Escola Mil·lenari** (Cardedeu) · 2022 – 2023. First-line support, LAN/WLAN, classroom infrastructure.
- **Degree in Cybersecurity — ENTI** (Barcelona) · 2026 → now.
- **Degree in Computer Engineering — Universitat de Girona** · 2025 – 2026.
- **Higher VET, multiplatform application development** — Escola Ginebró · 2023 – 2025.

</details>

<details>
<summary><b>Community &amp; hackathons</b></summary>

<br>

- **HackEPS 2026** (Lleida, 24 h) — *El Peó*: a Catalan/Spanish voice smartwatch for farm orders. The AI interprets, the backend decides; nothing runs without confirmation. Built test-first.
- **HackEPS 2025** — [GameOfNeighborhoods](https://github.com/DuckHats/UVLHackEPS2025), matching people to a Los Angeles neighbourhood.
- **UDG Racing Division** — full-stack developer, then software team coordinator.
- **A11YConf** volunteer · **CyberAgent** (Erasmus+) beta tester · MWC Barcelona and Barcelona Cybersecurity Congress attendee.

</details>

### certificates

<!-- gen:certs:start -->
- **Claude 101** — Anthropic · August 2026 · [verify](https://verify.skilljar.com/c/2feuc9oxupj8)
- **DevOps Fundamentals Certification Preparation** — EIGP · July 2026
- **Claude code in action** — Anthropic · March 2026 · [verify](https://verify.skilljar.com/c/xzi8if2nif5a)
- **Cybersecurity Fundamentals** — IBM · March 2026 · [verify](https://www.credly.com/earner/earned/badge/6fa346b8-e7e8-4d1d-b640-fbb8172f2261)
- **Security, compliance and governance for AI solutions** — Amazon Web Services · March 2026 · [verify](https://skillbuilder.aws/learn/YFACXFGBSJ/security-compliance-and-governance-for-ai-solutions/YZTVAG8P4Q)
- **Introduction to DevSecOps for Managers** — The Linux Foundation · March 2026 · [verify](https://www.credly.com/earner/earned/badge/1d6b5c5a-f9ab-49c8-9e43-36c9b81521f0)
<!-- gen:certs:end -->

### let's connect

<em><b>I like meeting people who build and break things.</b> Say hi — I'm happy to talk backend, application security &amp; AI.</em>

<p>
  <a href="https://www.gerardloriz.com">gerardloriz.com</a> ·
  <a href="https://www.linkedin.com/in/gerard-loriz-pou/">LinkedIn</a> ·
  <a href="https://tryhackme.com/p/F1ch3u5">TryHackMe</a> ·
  <a href="https://github.com/Gerijacki?tab=followers">Follow on GitHub</a>
</p>

---

<!-- gen:buildinfo:start -->
<div align="center">

[![build](https://github.com/Gerijacki/Gerijacki/actions/workflows/readme.yml/badge.svg)](https://github.com/Gerijacki/Gerijacki/actions/workflows/readme.yml) [![ci](https://github.com/Gerijacki/Gerijacki/actions/workflows/ci.yml/badge.svg)](https://github.com/Gerijacki/Gerijacki/actions/workflows/ci.yml) [![security](https://github.com/Gerijacki/Gerijacki/actions/workflows/security.yml/badge.svg)](https://github.com/Gerijacki/Gerijacki/actions/workflows/security.yml) [![health](https://github.com/Gerijacki/Gerijacki/actions/workflows/health.yml/badge.svg)](https://github.com/Gerijacki/Gerijacki/actions/workflows/health.yml)

<sub>This page is a build artefact. Every card above is an SVG generated from the GitHub API by <a href="https://github.com/Gerijacki/Gerijacki/tree/main/src">this repository's own generator</a> and committed by <a href="https://github.com/Gerijacki/Gerijacki/blob/main/.github/workflows/readme.yml">a scheduled workflow</a> — no third-party widget services. Last generated 2027-01-02. Latest release <a href="https://github.com/Gerijacki/Gerijacki/releases/tag/v2027.01.01">v2027.01.01</a> (2027-01-01). More at <a href="https://www.gerardloriz.com">gerardloriz.com</a>.</sub>

</div>
<!-- gen:buildinfo:end -->
