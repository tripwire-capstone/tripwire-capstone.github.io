---
title: Case Study
description: How we built Tripwire, from the problem it solves to the decisions behind it.
---

## Introduction

**Tripwire is an open-source, self-hosted failure-detection service for chat-based AI agents.**

Tripwire analyzes each incoming trace: a single user prompt, the agent's response, and the actions it took in between. As traces come in, Tripwire surfaces silent failures, such as the agent ignoring the user's instructions, confidently giving wrong answers, making the wrong tool call, or generally leaving the user frustrated.

A list of flagged traces, however, can still overwhelm small teams, given the volume of traces AI products produce. Tripwire takes the next step and cuts down that review work by grouping similar failures into clusters. Instead of 200 flagged traces, for example, the team sees a handful of distinct problems and how often each one happens. Through Tripwire's MCP server, a developer's coding agent can then read a cluster's failing traces and fix the underlying issue directly.

Tripwire deploys into your own AWS account through its CLI, so your traces never leave your infrastructure. (idk where to insert this in the intro if we should)

## Background

### Large Language Models (LLMs)

Large language models (LLMs) are AI systems trained on enormous collections of data, like books, websites and research papers. Essentially, LLMs are next-token predictors. They generate text one token at a time, using prior output as context for the next. This differentiates them from older software that mainly relied on regular expressions (regex) and exact keyword matching to understand and respond to text. This allows them to complete tasks that seemed impossible just a few years ago, such as writing code, summarizing documents or acting as an agent. Today, consumers have plenty of LLMs to choose from, like ChatGPT and Claude.

### Traces

According to [Husain and Shankar](https://hamel.dev/blog/posts/evals-faq/#q-what-is-a-trace), a trace is the complete record of everything that happens between a user's prompt and the final response. This includes every agent step, tool call, and their inputs and outputs. Tripwire expects each trace to cover one turn, which is one user message, the agent's LLM and tool calls, and its reply. A session groups all of the traces of one specific chat conversation.

Observability vendors define traces and spans in slightly different ways. [Alex Strick van Linschoten's analysis](https://alexstrick.com/posts/2025-06-04-instrumenting-an-agentic-app-with-arize-phoenix-and-litellm.html#llm-tracing-tools-naming-conventions-june-2025) breaks down how these naming conventions vary across tools.

### The Problem with LLMs

Unlike traditional software, LLMs don't always produce identical outputs for the same inputs. As a result, there are four common issues that can arise when you run them in production.

#### Silent Failures

LLMs can fail silently in many ways. Unlike traditional software, they often don't crash or throw errors when something goes wrong. Instead, they respond with confident but wrong answers. For example, a model can make up facts, return incorrectly formatted data or skip steps. All of this can happen while tests pass and everything looks fine on the surface. Often, no one reviews the traces until a bug reaches production and affects users.

#### Non-Determinism

If you send the same prompt to an LLM twice, you will often get two different answers. Models predict each next token based on probabilities rather than fixed rules. Unlike traditional code, the same input does not guarantee the same output.

## Existing Solutions

TODO: What teams use today and where it falls short.

## Introducing Tripwire

Where Tripwire sits:
Tripwire detects and groups silent failures while running entirely in a team's own AWS account. LLM observability platforms offer similar features, but not as open-source code that a team can self-host. Laminar is open-source, but its failure detection and grouping (Signals and clusters) are closed-source and require an enterprise license, while Raindrop is entirely closed-source. Because Tripwire is open-source and self-hosted, teams can detect and group failures without an enterprise license and without sending their users' conversations to a vendor.

Workflow/steps a developer takes:
A team begins by writing a Signal: a plain English check that runs on each new trace. For example, a team could create a "User Frustration" Signal from Tripwire's built-in Friction Detector template, which gives the instruction "Analyze this session for signs of user frustration or friction. Look for confusion, repeated attempts, or poor user experience." As traces come in, an LLM judge reads each one against this instruction and records every failure it finds as an event, with a short description, a severity level, and the parts of the trace that show the failure.

Workflow/steps a developer takes 2:
These flagged traces, or events, alone already surface silent failures, but a busy product can produce hundreds of them, many describing the same problem and overwhelming the team. Tripwire continues by grouping similar events into clusters. Each cluster gets a name and a count, such as "Doesn't share the confirmed reservation details: 34 events in 20 conversations," so the team sees a short list of distinct problems and how often each one happens.

(continue by then talking about the cli, what it does, pointing their app at tripwire, seeing traces with signals, seeing clusters form, the mcp at the end)

Transition into Architecture:

## Architecture

TODO: How Tripwire's parts fit together.

## Design Decisions and Tradeoffs

TODO: The main choices we made, what we rejected, and why.

## Challenges

A standalone LLM-monitoring product has to run on infrastructure it doesn't control, prove its judgments are good when there is no answer key, and get a new team from nothing to useful traces.

### Making Laminar Invisible

- Why Laminar is still underneath: it handles trace ingestion and storage, so we didn't have to build them
- The problem: Laminar has no public API for managing projects and keys
  - Tripwire signs in to Laminar as its own service account and uses Laminar's internal routes
  - Users never get a Laminar account
- Tripwire's own trace views, so users never open Laminar's UI
- What it cost
  - Laminar's version is pinned, because internal routes can change on upgrade
  - Security trade-off: Laminar's passwordless sign-in is reachable through the load balancer (open finding)

### How Do We Know It Works?

- The problem: real traffic has no ground truth, so nobody knows which failures a good system should find
- park-traffic: a controlled experiment
  - Simulated park-booking conversations with planted bugs and an answer key
  - Decoy: a correct "sold out" that still frustrates the user
  - Limits: it only finds what we planted; the simulated users have their own failure modes (phantom clusters)
- τ-bench: a realism check
  - Customer-support conversations with natural, unplanted failures
  - Limits: pass/fail per conversation only, no per-turn answer key, less control over the mix
- Measuring cluster quality
  - Scoring clusters against park-traffic's answer key
  - Run-to-run noise: average over runs; small differences are ties
  - Benchmark: Laminar Cloud's own Signals on the same traces

### Onboarding: From Nothing to First Trace

- The goal: a new team goes from no deployment to traces flowing without touching Laminar
- TODO: the hardest parts of onboarding, and what we learned

## Future Work

TODO: What we would build next.
