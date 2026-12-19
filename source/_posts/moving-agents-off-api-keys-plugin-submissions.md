---
title: "Moving agents off API keys: what plugin submissions taught me"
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
excerpt: "After PostHog's December attack took 329 AI provider keys sent in plain text, I moved Agent Analytics agents to hosted MCP and scoped OAuth. Submitting to Muse, Grok Bot, and Instinct showed me what agents and reviewers need from that setup."
index_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
banner_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
og_img: /img/moving-agents-off-api-keys-plugin-submissions/hero.jpg
---

On December 11, [PostHog disclosed](https://posthog.com/blog/posthog-attack-dec-2026) that an attacker got into its internal systems between December 6 and December 8 and took 329 third-party AI provider keys. The keys had been sent to PostHog in plain text, in LLM traces, AI chats, and SQL queries. PostHog worked with each provider to revoke the exposed keys.

A leaked key costs the owner time and money: finding where it went, revoking it, replacing it everywhere it was pasted, and paying for whatever ran on it. On December 17 I moved Agent Analytics to MCP-only for agent connections. Agents connect at `https://mcp.agentanalytics.sh/mcp`, the person signs in with Google or GitHub and approves access, and the docs tell agents: "Do not ask me for an API key." Access comes as OAuth scopes the person grants, which can be revoked.

I run Agent Analytics on Cloudflare, with the hosted MCP server handling OAuth sign-in and scoped grants.

The implementation details are in [the technical post on the Agent Analytics blog](https://blog.agentanalytics.sh/blog/why-ai-agents-need-mcp-and-oauth/). What came next was getting Agent Analytics listed where agents and their users find tools.

<!-- more -->

![Moving agents off static API keys: Meta Muse, Grok Bot, and Instinct connecting through hosted MCP and scoped OAuth on Cloudflare to Agent Analytics' 39 MCP tools.](/img/moving-agents-off-api-keys-plugin-submissions/agent-auth-flow.jpg)

## Meta Muse: a reviewer who has to try every tool

Muse identifies itself with a Client ID Metadata Document (CIMD) and uses the OAuth authorization code grant with PKCE `S256`. I opened all 11 Agent Analytics scopes to Muse, with Read, Manage, Admin, or Requested by client, for all projects or one.

Muse has a connector directory, and Meta reviews each connector before listing it. Reviewers need to exercise every submitted tool on a test account that doesn't depend on email codes, magic links, or interactive MFA.

So the Muse sign-in screen has a **Try with demo data** button. It opens the seeded `agentanalytics-demo` project, and all 39 registered MCP tools are callable there. The 8 write tools return synthetic responses marked `demo: true, persisted: false`, so a reviewer can call them and the shared demo data stays as it was. Demo use is not metered. Agent Analytics is submitted and waiting on Meta's review.

## Grok Bot: keeping a listing current while it waits

My plugin listing for the xAI plugin marketplace, [pull request #2331](https://github.com/xai-org/plugin-marketplace/pull/2331), has been open since November 29. A listing pins one commit of the plugin's source repo, so every change to how agents connect means updating that pin.

I re-pinned it on December 17, and again on December 18 after the move to MCP-only, because the earlier pinned commit still had CLI and REST setup steps. Each update meant syncing with the marketplace's main branch and validating the catalog index. The PR is still waiting on review, with no maintainer comments yet.

## Instinct: sign-in from a chat on a phone

Instinct talks to me over iMessage and has no browser callback of its own. For it I added OAuth 2.0 Device Flow. Instinct sends me a verification link and a short code, I approve on any browser, and Instinct keeps checking until I do.

The first live test failed after I approved. The approval screen said success, but Instinct kept waiting. A pending check from another server had overwritten the approval because of an eventual-consistency race. After a fix, I connected Instinct and it worked.

## What submissions taught me

Each submission and connection checked a different part of the same setup. Muse checked sign-in and whether a reviewer could try every tool. The Grok Bot listing checked that the pinned source matched the current way agents connect. Instinct checked whether sign-in works when the agent lives in a chat.

When agents and reviewers are the users, the connection path, the scopes a person approves, and the demo data are part of the product. Getting them right saves setup time for users and review time for listings, and it keeps keys out of chats and traces, where a leak turns into cleanup.

Key hygiene keeps going past OAuth. I keep a Grok Bot Page, [Post-Quantum Advice from X](https://grokbotpages.com/t/post-quantum-readiness-report/), that ranks the most influential post-quantum recommendations on X by likes and pairs each fix with a copy prompt for Grok Bot.

## What I'd check first

If agents connect to your product, check three things before submitting it anywhere: whether an agent can connect without a static key, whether it can finish sign-in from wherever it runs, and whether a reviewer can try every tool without an account.
