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

Note: Here's a potential narrative if you're thinking of changing the background section, Nestor

LLMs are flexible → agents use that to call tools → but agents fail silently, unpredictably and in free text → so teams need to see what the agent did → traces record it → evals check traces before release, but only monitoring real traffic catches what users hit → but there are too many traces to read → so an LLM judge reads them → but the judge produces hundreds of flags → so embeddings and clustering group them into a few problems → existing tools do parts of this → Existing Solutions

### Large Language Models (LLMs) and AI Agents

Large language models (LLMs) are AI systems trained on enormous amounts of text, like books, websites, and research papers. LLMs are next-token predictors. They generate text one token at a time, using prior output as context for the next. This differentiates them from older software that mainly relied on regular expressions (regex) and exact keyword matching to understand and respond to text. This allows them to complete tasks that seemed impossible just a few years ago, such as writing code, summarizing documents, or acting as an agent. Today, consumers have plenty of LLMs to choose from, like ChatGPT and Claude.

An AI agent is a software program that can act autonomously on behalf of a user or another system. It can pursue goals, plan steps, and complete tasks using tools. Its control flow is usually determined by an LLM.

### The Problem with LLMs

Here are three common issues can arise when you run LLMs in production:

#### Silent Failures

LLMs often don't crash or throw errors when something goes wrong. Instead, they output confident but incorrect answers. A model can make up facts, return improperly formatted data, or even skip steps in its instructions. The app may look fine on the surface, but issues lurk underneath and show up once users run into them.

#### Non-Determinism

If you send the same prompt to an LLM, there's no guarantee that you'll get the same answer twice. Models predict each next token based on probabilities, so the same inputs can produce wildly different outputs. This makes LLM behavior difficult to debug. If the same inputs don't produce the same outputs, how can you be sure that changes to the codebase actually reduce bugs? And how can you determine the exact place in the codebase causing the issue?

#### Free-Text Output

LLMs generate text that looks like a real person typing a reply. This works well for chatbots, allowing the model to give natural responses across a wide range of situations. However, that same flexibility becomes a problem when another program needs to parse the output. Since the LLM's response is free text, the format of a result isn't guaranteed. In the worst case, the model's output can cause the other program to crash.

### Evals vs. monitoring

Teams use traces in two main ways: evals and monitoring.
When teams check quality before release, that is evals. Checking quality after release is called monitoring. Evals only catch the problems a team thought to test for. Monitoring can catch issues that real users run into. Tripwire is a monitoring tool: it checks traces from real traffic.

### Traces

According to [Husain and Shankar](https://hamel.dev/blog/posts/evals-faq/#q-what-is-a-trace), a trace is the complete record of everything that happens between a user's prompt and the final response. This includes every agent step, tool call, and their inputs and outputs. Tripwire expects each trace to cover one turn, which is one user message, the agent's LLM and tool calls, and its reply. A session groups all of the traces of one specific chat conversation.

There are a number of tools available for recording LLM and AI agent traces. One such example is Laminar, an observability platform. A common problem that developers using these platforms encounter is that traces can be plentiful, and a single trace can be very long. The problem with this is that developers are so bogged down by the number of traces that they don't have time to read all of them for potential errors.

### LLM-as-a-Judge

A team can perform monitoring automatically through LLM-as-a-judge. Since LLM output is free text, it can't be checked with exact matching, but another LLM can read it for meaning. Here, an LLM can be used to automatically grade the outputs of other LLMs or agents. In Tripwire's case, its judge evaluates a trace and creates findings based on the instructions a team gives it.

### Embeddings and Clustering

Tripwire can group previously detected findings using embeddings and clustering. An embedding turns a piece of text into a list of numbers based on its meaning. This allows similar findings to end up close together even when they're worded differently. Clustering then groups the findings that are close. As a result, hundreds of flagged traces become a few distinct problems. This allows teams to see what went wrong and how often it happens.

## Existing Solutions

There are many commercial products and open-source projects for monitoring AI agents in production. Some focus on tracing, recording each step an agent takes so an engineer can inspect it later. Others go further: they read the agent's conversations, flag the ones where something went wrong, and group similar failures so a team can see its biggest problems at a glance.

We looked at many tools in this space and chose to build one that combines tracing with automatic detection of of user-defined issues. We call this a signal.

### Open Source Solutions

Laminar is an open-source tracing platform for AI agents. Its Signals feature lets a team describe a problem in plain language. Laminar then checks every trace for it, groups the matching events and sends Slack or email alerts. Laminar is open core, however: the self-hosted open-source version leaves out Signals, event clusters and Slack alerts, which need an enterprise license key.

### Managed Services

Raindrop is a managed service built specifically for monitoring AI agents. It detects problems such as task failures, user frustration and refusals using small trained classifiers, groups them into issues, and alerts the team. It's one of the more complete products in this space, and its newer releases aim to propose and check fixes automatically. It's a closed, hosted platform, so a team's conversations are sent to and stored by Raindrop.

### Tradeoffs

Many open-source tools provide tracing and per-trace scoring, but they take extra work to turn those scores into something actionable. Open-source platforms either leave the grouping of failures to the user or, like Laminar Cloud and Raindrop, keep it behind a paid license. A user also has to set up and run the infrastructure that hosts the platform and connect it to their agent. That's extra work, but it gives the team full control of the system and ownership of its data, which matters when conversations contain sensitive user information.

Managed services provide technical support, reliability and advanced detection features out of the box. They also remove the need to set up and manage infrastructure. The cost is data ownership: every production conversation leaves the team's infrastructure. These benefits also come at a higher price.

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

## How We Built Tripwire

#### Trace Ingestion: Laminar as the Trace Ingestion

Tripwire at its core is meant to assist in surfacing silent failures with its open-source Signals and clustering. To begin doing so Tripwire first requires a way to recieve and store traces at production volume. That is, the actions an LLM observability platform provides. The option existed for the Tripwire team to build one from scratch, but this required building a large system of its own, unrelated to the problem Tripwire set out to solve. With this in mind, the Tripwire team made the decision to build Tripwire on top of Laminar's open-source LLM observability platform that already handles trace ingestion and storage.

Building on Laminar came with tradeoffs. Tripwire manages Laminar projects and keys through Laminar's internal routes, and reads traces with queries written against Laminar's storage tables. Both can change between releases, so each deployment pins a specific Laminar version. A new Laminar release never breaks Tripwire on its own, but staying current with Laminar means testing Tripwire against each new version and updating it where needed. In return, building on Laminar provided a benchmark. As the same traces live in both Laminar and Tripwire, we could send identical traces to Laminar Cloud and compare Tripwire's clusters directly against Laminar's closed-source ones (see [How Do We Know It Works?](#how-do-we-know-it-works)).

#### Tripwire's Backend: Workers and a Shared Database

Tripwire's backend runs as five services: four workers, background programs that each handle one stage of processing a trace, and an API that serves the dashboard and the MCP server. Tripwire's coupling with Laminar is confined to a few of these components, which treat Laminar as a black box, only reading traces and spans from it.

#### Poller

The poller is a background process that brings new traces into Tripwire. Every 10 seconds, it asks Laminar for traces that finished at least 15 seconds ago. Laminar's SDK (code) inside the user's app sends a trace's steps in batches, so some steps can arrive a few seconds after the trace has ended. The 15-second wait lets those late steps arrive, so the judge sees the whole trace. For each new trace, the poller checks each active signal's filters. It creates a job only for the signals that match. Then it saves the trace and one waiting job, called a run, for each matching signal. So, a job is basically one trace paired with one signal. The runner picks up those jobs next.

#### Runner

The runner is a background process that judges traces. It runs 4 worker threads. Each thread takes one waiting job from the `signal_runs` table, which acts as the job list. It reads the trace's steps from Laminar and asks the LLM judge whether the trace shows the signal's problem. Then it saves the result and any events. If judging fails, the job goes back in line and is retried later. It's marked failed when it runs out of tries.

#### Clusterer

#### Notifier

The notifier is a background process that sends Slack alerts. Every 15 seconds, it checks the database for two kinds of news: new critical events and new clusters. A critical event only alerts if it's the first one in its cluster, so repeats are skipped. A new cluster always alerts. If a send fails, the notifier tries again later. Once Slack works again, it posts a note saying how many alerts were missed.

#### API and MCP (not a worker)

## Infrastructure

#### AWS stuff like compute, storage, networking, deployment layers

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

We didn't have access to a live chatbot in production with real visitors, and we couldn't reasonably generate the volume of traffic needed by interacting with a chatbot manually. Even with a live chatbot, we wouldn't know when Tripwire's flags and clusters were right without checking every conversation by hand. Therefore, to test and iterate on Tripwire, we built a synthetic traffic benchmark, which includes simulated visitors, a national-park booking chatbot, and planted bugs with an associated answer key. The answer key indicates the turn in which a bug occurred. We used the benchmark to test Tripwire's ability to flag traces and cluster related failures; it was not used to test the chatbot. The benchmark let us generate repeatable, realistic-looking traffic, which we used to iterate on Signal and cluster quality. We later ran the same benchmark against Laminar's Signals: results below; details in the deep dive.

The benchmark's answer key told us which turn each bug was planted in, enabling us to check whether Tripwire's clusters matched the planted bugs. Matching can go wrong in two ways: (1) a cluster mixes bugs, (2) a bug gets scattered. Purity guards against mixing: each grouped turn asks, "What share of the turns within my cluster, myself included, have my bug?" Completeness<sup><a href="#note-purity-completeness" id="ref-purity-completeness">1</a></sup> checks for scattering: each turn with a planted bug asks, "What share of the total turns with my bug are in my cluster?" Both are important because each metric on its own can be gamed for a favorable score. With one catch-all cluster, completeness is always perfect. With a few small clusters that contain obvious cases, purity scores high as well because everything else is left ungrouped.

Across 8 runs of 100 conversations each, both Tripwire and Laminar had a similar rate of planted-bug detection. However, Laminar had a clear lead on the party-size bug, for which both systems had the lowest detection rate (see Table 1). Both scored similarly high on purity, around 0.9, meaning that roughly 9 in 10 turns in a cluster shared the same bug. But completeness scores differed considerably (0.74<sup><a href="#note-per-finding" id="ref-per-finding">2</a></sup> vs 0.32 for the Issues signal, see Table 2), largely because Tripwire tends to group most of the turns it flags, unlike Laminar. Of the turns with a planted bug, Tripwire flagged and grouped 71% as Issues, against Laminar's 42% (see Figure 1).

**Table 1:** Share of planted-bug turns flagged as Issues, averaged over 8 park-traffic runs.

| Planted bug | What goes wrong | Tripwire | Laminar |
| --- | --- | --- | --- |
| Wrong date | Friday and Saturday bookings are saved one night later than requested | 100% | 100% |
| Lookup timeout | Park details for one park time out | 99% | 99% |
| Wrong park | A request about Glacier (Montana) returns Glacier Bay (Alaska) | 78% | 80% |
| Party size | Bookings for more than 6 people fail, though the real limit is 8 | 39% | 51% |

**Table 2:** Purity and completeness, averaged over 8 park-traffic runs.

| Signal | Purity (Tripwire / Laminar) | Completeness (Tripwire / Laminar) |
| --- | --- | --- |
| Issues | 0.91 / 0.87 | 0.74 / 0.32 |
| User friction | 0.90 / 0.91 | 0.42 / 0.11 |

![Bar chart of every turn where a planted bug fired, across 8 park-traffic runs, for the Issues signal. Tripwire flagged and grouped 71%, flagged but did not group 6%, and did not flag 23%. Laminar: 42%, 38% and 20%.](../../assets/where-the-bug-turns-go.png)

**Figure 1:** Where the bug turns go, for the Issues signal.

While Tripwire scored well against these metrics, it was tuned on earlier runs of the same traffic generator. The 8 runs that we used for scoring were not used for tuning, but came from the same generator, giving Tripwire a home advantage. We also ran both systems on traffic generated with τ-bench, a published benchmark for LLM agents, used only as a source of more realistic traffic. Neither system was tuned on it. Tripwire again grouped more turns into more clusters than Laminar, but without an answer key, we can't score the grouping or tell whether that's better.

These results have some known limitations. They're based on one simulated app with four planted bugs, not real user traffic. Additionally, the synthetic traffic we generated had an unrealistically high failure rate compared with chatbots in production. Finally, Tripwire flagged more of the turns with no planted bug as Issues (37% vs 29%). Because the scores only count turns with a planted bug, these extra flags didn't lower Tripwire's scores.

**Notes**

1. <span id="note-purity-completeness"></span>Purity and completeness are BCubed precision and recall (extended BCubed, Amigó et al. 2009). <a href="#ref-purity-completeness" aria-label="Back to text">↩</a>
2. <span id="note-per-finding"></span>Counting each Tripwire finding separately, instead of each flagged turn, gives 0.56, still well ahead of Laminar's 0.32. <a href="#ref-per-finding" aria-label="Back to text">↩</a>

### Onboarding: From Nothing to First Trace

- The goal: a new team goes from no deployment to traces flowing without touching Laminar
- TODO: the hardest parts of onboarding, and what we learned

## Future Work

TODO: What we would build next.
