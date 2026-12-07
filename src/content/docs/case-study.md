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

TODO: The problem domain a reader needs before Tripwire makes sense.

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

TODO: The hardest problems we hit and how we solved them.

## Future Work

TODO: What we would build next.
