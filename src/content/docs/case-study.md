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

### Where Tripwire Fits

Tripwire detects and groups silent failures while running entirely in a team's own AWS account. LLM observability platforms offer similar features, but not as open-source code that a team can self-host. Laminar is open-source, but its failure detection and grouping (Signals and clusters) are closed-source and require an enterprise license, while Raindrop is entirely closed-source. Because Tripwire is open-source and self-hosted, teams can detect and group failures without an enterprise license and without sending their users' conversations to a vendor.

### From Signals to Clusters

A team begins by writing a Signal which is a plain English check that runs on each new trace. For example, a team could create a "User Frustration" Signal from Tripwire's built-in Friction Detector template, which gives the instruction "Analyze this session for signs of user frustration or friction. Look for confusion, repeated attempts, or poor user experience." As traces come in, an LLM judge reads each one against this instruction and records each failure it finds in that trace as one or more events, with each event holding a short description, a severity level, and the offending parts of the trace.

Events alone are enough to surface silent failures, but a busy product can still produce hundreds, still overwhelming the team with too much information to sift through and read. Tripwire addresses this issue by grouping similar events together into clusters. Each cluster gets a name that reflects its events, and a count of the events and conversations it covers. Teams are then able to see a short list of distinct problems and how often each one happens.

### Getting Started
Before Tripwire can surface silent failures with Signals and clusters, a team needs to deploy it to their AWS account and add the necessary SDK to their AI product to record each trace for Tripwire. Tripwire's CLI handles the deployment, building Tripwire in the team's account in about 16 minutes. 

For the necessary coding changes, Tripwire utilizes an agent-guided setup which hands the work to the team's coding agent. A single command in the terminal gives the team's chosen agent Tripwire's setup instructions. The agent then adds the SDK to the product while keeping the developer in the loop by stopping to ask when there's real choices to make. The same command also connects the coding agent to Tripwire's MCP server.

### A Closed Loop
Once Tripwire recieves traces and formed clusters, Tripwire's dashboard provides the information needed for a team to begin addressing the surfaced silent failures. Besides visiting the dashboard, Tripwire also uses webhooks through Slack to alert the team when a Signal finds a critical failure or when a new cluster forms. These alerts come with information such as the cluster's name, the number of events in the cluster, and how many conversations the cluster covers.

To aid in closing the loop, Tripwire also provides an MCP server that gives teams the opportunity to ask their coding agents for updates and suggestions for codebase fixes. A developer can ask the agent for updates, and the agent reads the biggest clusters and their likely causes from the server. It then follows Tripwire's investigation instructions and finds the code responsible, such as a system prompt or a tool definition, and proposes the smallest fix. The agent, however, implements no coding changes until the developer agrees. Once a fix ships, every new trace is still judged against every active Signal, so the team can see whether the targeted cluster stopped growing, and whether the change caused a regression with other clusters growing or new ones forming.


## Architecture

TODO: How Tripwire's parts fit together.

## Design Decisions and Tradeoffs

TODO: The main choices we made, what we rejected, and why.

## Challenges

TODO: The hardest problems we hit and how we solved them.

## Future Work

TODO: What we would build next.
