---
title: "Moving agents off API keys: why OAuth and MCP matter today"
date: 2026-12-19 10:00:00
tags:
  - ai-agents
  - mcp
  - oauth
  - security
  - product-management
  - agent-analytics
categories:
  - ai
  - product-management
excerpt: "Static API keys pasted into agent chats and traces turn into expensive cleanup when they leak. Here is why products are moving to hosted MCP with scoped OAuth, and what to build today before submitting to agent directories."
index_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
banner_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
og_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
---

On December 11, [PostHog disclosed](https://posthog.com/blog/posthog-attack-dec-2026) that an attacker accessed its internal systems between December 6 and December 8 and took 329 third-party AI provider keys. Those keys were not stolen from a vault. Users had sent them in plain text inside LLM traces, AI chats, and SQL queries. PostHog had to work with each provider to revoke them.

That incident shows the real cost of static API keys in an agent workflow. A leaked key costs the owner both time and money: hunting down every chat, config, and trace where it was pasted, revoking and rotating it, and paying for whatever ran on it before anyone noticed.

If your product connects to AI agents today, the safest default is to stop asking users to paste API keys altogether. Move agent connections to a hosted MCP endpoint backed by scoped OAuth, where a user signs in with an existing identity provider like Google or GitHub, picks the exact access level to grant, and can revoke that grant in one click. For Agent Analytics, that means connecting agents through `https://mcp.agentanalytics.sh/mcp` on Cloudflare with docs that tell agents directly: "Do not ask me for an API key."

The implementation walkthrough is in [the technical post on the Agent Analytics blog](https://blog.agentanalytics.sh/blog/why-ai-agents-need-mcp-and-oauth/). The harder part starts once OAuth works: making that connection hold up across real agent platforms, chat-based agents, and directory reviewers.

<!-- more -->

![Moving agents off static API keys: Meta Muse, Grok Bot, and Instinct connecting through hosted MCP and scoped OAuth on Cloudflare to Agent Analytics' 39 MCP tools.](/img/moving-agents-off-api-keys-plugin-submissions/agent-auth-flow.jpg)

## Design for scoped grants and zero-friction directory reviews

Agent directories do not just read your docs; reviewers have to run your tools. Platforms like Meta Muse identify themselves with a Client ID Metadata Document (CIMD) and use the OAuth authorization code grant with PKCE `S256`. Before listing a connector, reviewers need to exercise every submitted tool on a test account without hitting email verification codes, magic links, or interactive MFA.

Two practical choices make that review fast and keep production data safe:

- **Offer clear scope presets instead of all-or-nothing access.** Let users choose between read-only, management, admin, or client-requested scopes, and let them restrict access to a single project instead of their whole account. Scoped grants limit blast radius when something goes wrong and give cautious users a reason to connect.
- **Put a one-click demo mode directly on the OAuth sign-in screen.** A **Try with demo data** path that opens a seeded project lets a reviewer call every registered tool right away. In Agent Analytics, all 39 MCP tools are callable against `agentanalytics-demo`, while the 8 write tools return synthetic responses marked `demo: true, persisted: false` and demo traffic stays unmetered. Reviewers can test writes without mutating shared data, and listings do not stall waiting on test credentials.

## Keep marketplace listings pinned to the current connection flow

Plugin marketplaces often pin a specific commit of your plugin's source repository rather than tracking your default branch. That is how listings work in the xAI plugin marketplace (for example, Agent Analytics' open listing in [pull request #2331](https://github.com/xai-org/plugin-marketplace/pull/2331)).

If you migrate from CLI or REST API-key setup to MCP-only OAuth while a marketplace PR is waiting for review, an older pinned commit will still instruct agents and reviewers to use the deprecated flow. Every time your onboarding path changes, re-pin the listing commit, sync with the marketplace's main branch, and re-validate the catalog index before a reviewer looks at it. That saves weeks of back-and-forth when your PR finally reaches the front of the queue.

## Support OAuth Device Flow for agents without a browser

Not every agent runs inside a web app with a browser callback. Agents that live in iMessage, SMS, WhatsApp, or terminal sessions, like Instinct over iMessage, cannot receive a standard OAuth redirect.

If you only support browser-redirect OAuth, chat-based agents will either break or fall back to asking the user for a static API key. Adding OAuth 2.0 Device Flow solves this cleanly: the agent sends the user a verification link and a short code, the user approves in any browser, and the agent polls until approval completes.

One subtle bug to watch for when implementing Device Flow across distributed infrastructure is an eventual-consistency race: a pending poll hitting another edge node can overwrite a fresh approval if state transitions are not handled carefully, leaving the browser showing success while the agent waits forever. Test the full approval loop live from a real chat client before shipping.

## What to do today

Moving off static API keys saves your users setup time, avoids expensive leak cleanup, and gets your product ready for agent directories that require OAuth anyway. Before submitting a connector anywhere, check four things:

1. **Remove static keys from the agent path.** Expose a hosted MCP endpoint with revocable, scoped OAuth grants so keys never land in prompts or traces.
2. **Add a non-destructive demo path on the sign-in screen.** Let directory reviewers test every read and write tool without MFA, magic links, or mutating shared data.
3. **Support OAuth Device Flow alongside browser redirects.** Make sure agents running in chat apps or terminals can sign in without falling back to pasted secrets.
4. **Re-pin open marketplace PRs whenever auth changes.** Keep every pending directory submission aligned with your current onboarding flow.

Key hygiene also extends beyond OAuth. For teams thinking ahead on cryptography, [Post-Quantum Advice from X](https://grokbotpages.com/t/post-quantum-readiness-report/) collects the most-liked post-quantum recommendations on X and pairs each fix with a ready-to-run prompt.
