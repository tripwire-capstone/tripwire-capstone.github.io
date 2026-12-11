---
title: Case Study
description: How we built Tripwire, from the problem it solves to the decisions behind it.
---

## Introduction

**Tripwire is an open-source, self-hosted silent failure-detection service for chat-based AI agents.**

Tripwire analyzes each incoming trace: a single user prompt, the agent's response, and the actions it took in between. As traces come in, Tripwire surfaces silent failures, such as the agent ignoring the user's instructions, confidently giving wrong answers, making the wrong tool call, or generally leaving the user frustrated.

A list of flagged traces, however, can still overwhelm small teams, given the volume of traces AI products produce. Tripwire takes the next step and cuts down that review work by grouping similar failures into clusters. Instead of 200 flagged traces, for example, the team sees a handful of distinct problems and how often each one happens. Through Tripwire's MCP server, a developer's coding agent can then read a cluster's failing traces and fix the underlying issue directly. Tripwire deploys into a team's own AWS account through its CLI, so their traces never leave their infrastructure.

## Background

### Difficulties with LLMs and AI Applications

AI-based applications differ from traditional software in their susceptibility to fail without throwing an exception or timing out. AI products tend to fail silently, such as by confidently giving incorrect information or ignoring instructions. The user's request goes through, and they get a response back from the agent with normal latency and an empty error log. In such scenarios the user still receives a faulty response despite operational metrics looking normal.

Catching this behavior is difficult because the Large Language Models (LLMs) behind AI applications are non-deterministic. Sending the same prompt to an LLM twice doesn't guarantee the same response or behavior. The wording in the response will most likely differ, creating the possibility of a failure in one not appearing in the next. If the same inputs don't produce the same outputs, how can a developer be sure that changes to the codebase actually reduce bugs? Beyond that, how can the developer determine the exact place in the codebase causing the issue?

Plain-language responses make LLM output difficult to check with deterministic code. Developers can force the output into a fixed format, but this does not ensure that its content is correct. Traditional programs compare a function's return value to an expected result. However, because an LLM's wording changes from run to run, there's no single expected result to compare against. Telling them apart requires understanding what the reply means. In practice, this relies largely on developers reading responses manually or utilizing an LLM to do so.

### Difficulties with Traces

Whether a person or an LLM does the checking, the process requires a record of the agent's actions. This record is known as a trace. Trace is an overloaded term with multiple competing conventions. According to [Hamel Husain and Shreya Shankar](https://hamel.dev/blog/posts/evals-faq/#q-what-is-a-trace), a trace is the complete record of everything that happens between a user's prompt and the final response. This includes every agent step, tool call, and their inputs and outputs. Tripwire adopts this convention and expects each trace to cover one turn, which is one user message, the agent's LLM and tool calls, and its reply. A session groups all of the traces of one specific chat conversation.

Teams check their agents with offline evals and online evals (also called monitoring). Offline evals work like unit tests for an agent. A team takes a set of example inputs and defines what a good response looks like for each one. This method only covers cases the team thought to include, however. Online evals, or monitoring, check traces from real traffic. Monitoring real production traces allows teams to catch cases they previously didn't consider.

AI observability platforms such as Braintrust and Laminar provide teams an easy way to collect production traces, but this creates a problem of overwhelming teams with too many traces to read. As Laminar's own team [puts it](https://news.ycombinator.com/item?id=50154029), "You can end up paying to store traces that nobody has time to read or extract value from." [Husain and Shankar](https://hamel.dev/blog/posts/evals-faq/#q-how-much-of-my-development-budget-should-i-allocate-to-evals), for example, report spending "60-80% of our development time on error analysis and evaluation" in their projects.

A team can streamline this process by automating monitoring through an LLM-as-a-judge approach. Here, an LLM reads and grades the traces instead of individual developers. Doing so still creates hundreds of flags with many describing the same underlying failure. Some observability platforms are beginning to go further with this, grouping similarly flagged failures into a handful of distinct problems.

## Existing Solutions

Many commercial and open-source tools monitor AI agents in production. Most record traces, and some also flag failing traces and group similar failures together. In our research in this area, we've found that those detection features are usually closed source. Managed services such as Raindrop are entirely closed source, and open-core platforms such as Laminar keep these features closed-source and behind an enterprise license.

### Open Source Solutions

Laminar is an open-source tracing platform for AI agents. Its Signals feature lets a team describe a problem in plain language. Laminar then checks every trace for it, groups the matching events and sends Slack or email alerts. Laminar is open core, however: the self-hosted open-source version leaves out Signals, event clusters and Slack alerts, which need an enterprise license key.

### Managed Services

Raindrop is a managed service built specifically for monitoring AI agents. It detects problems such as task failures, user frustration and refusals using small trained classifiers, groups them into issues, and alerts the team. It's one of the more complete products in this space, and its newer releases aim to propose and check fixes automatically. It's a closed, hosted platform, so a team's conversations are sent to and stored by Raindrop.

## Introducing Tripwire

### Where Tripwire Fits

Tripwire detects and groups silent failures while running entirely in a team's own AWS account. LLM observability platforms offer similar features, but not as open-source code that a team can self-host. Because Tripwire is open source and self-hosted, teams can detect and group failures without an enterprise license and without sending their users' conversations to a vendor. This ownership matters when conversations contain sensitive user information. Because the detection code is open, teams can also inspect and modify how failures are detected and grouped to suit their agent.

Self-hosting has its own costs. The team runs the infrastructure and is responsible for its maintenance and reliability. Tripwire has a CLI to handle deployment, but a managed service remains simpler for teams that would rather not run infrastructure at all.

### From Signals to Clusters

Tripwire borrows two terms from Laminar and Raindrop. A signal ([Laminar](https://laminar.sh/docs/signals/introduction), [Raindrop](https://www.raindrop.ai/docs/platform/signals)) is a failure definition written by the developer in plain language. An LLM evaluates every trace against each signal. A cluster ([Laminar](https://laminar.sh/docs/signals/clusters)) is a group of similar flagged traces within one signal.

A team begins by writing a Signal, which is a plain English check that runs on each new trace. For example, a team could create a "User Frustration" Signal from Tripwire's built-in Friction Detector template, which gives the instruction "Analyze this session for signs of user frustration or friction. Look for confusion, repeated attempts, or poor user experience." As traces come in, an LLM judge reads each one against this instruction and records each failure it finds in that trace as one or more events, with each event holding a short description, a severity level, and the offending parts of the trace.

Events alone are enough to surface silent failures, but a busy product can still produce hundreds, still overwhelming the team with too much information to sift through and read. Tripwire addresses this issue by grouping similar events into clusters. Each cluster gets a name that reflects its events, and a count of the events and conversations it covers. Teams are then able to see a short list of distinct problems and how often each one happens.

### Getting Started

A team sets up Tripwire by deploying it to their AWS account and adding our SDK to their AI product. Tripwire's CLI handles the deployment by building Tripwire in the team's account.

Tripwire offers an agentic setup that hands the necessary coding changes to the team's coding agent. A single command in the terminal gives the team's chosen agent Tripwire's setup instructions. The agent then adds the SDK to the product. It keeps the developer in the loop by stopping to ask when there are real choices to make. The same command also connects the coding agent to Tripwire's MCP server.

### A Closed Loop

Once Tripwire has received traces and formed clusters, its UI provides the information needed for a team to begin addressing the surfaced silent failures. Tripwire also uses webhooks through Slack to alert the team when a Signal finds a critical failure or when a new cluster forms. These alerts come with information such as the cluster's name, the number of events in the cluster, and how many conversations the cluster covers.

Tripwire also provides an MCP server that gives teams the opportunity to ask their coding agents for updates on clusters and suggestions for codebase fixes. The server gives the developer's agent the biggest clusters and each cluster's failing traces when the developer asks. The agent then follows Tripwire's investigation instructions to find the code responsible, such as a system prompt or a tool definition. It proposes the smallest fix but implements no changes until the developer agrees Once a fix ships, every new trace is still judged against every active Signal, so the team can see whether the targeted cluster stopped growing, and whether the change caused a regression with other clusters growing or new ones forming.

## How We Built Tripwire

### Trace Ingestion: Laminar as the Trace Ingestion

Tripwire at its core is meant to assist in surfacing silent failures with its open-source Signals and clustering. To begin doing so Tripwire first requires a way to recieve and store traces at production volume. That is, the actions an LLM observability platform provides. The option existed for the us to build one from scratch, but this required building a large system of its own, unrelated to the problem we set out to solve. With this in mind, we made the decision to build Tripwire on top of Laminar's open-source LLM observability platform that already handles trace ingestion and storage.

Building on Laminar came with tradeoffs. Tripwire manages Laminar projects and keys through Laminar's internal routes, and reads traces with queries written against Laminar's storage tables. Both can change between releases, so each deployment pins a specific Laminar version. A new Laminar release never breaks Tripwire on its own, but staying current with Laminar means testing Tripwire against each new version and updating it where needed. It also means every deployment has to run Laminar alongside Tripwire (see [Inheriting Laminar](#inheriting-laminar)). In return, building on Laminar provided a benchmark. As the same traces live in both Laminar and Tripwire, we could send identical traces to Laminar Cloud and compare Tripwire's clusters directly against Laminar's closed-source ones (see [How Do We Know It Works?](#how-do-we-know-it-works)).

### Tripwire's Backend: Workers and a Shared Database

Tripwire's backend runs as five services: four workers, background programs that each handle one stage of processing a trace, and an API that serves the dashboard and the MCP server. Tripwire's coupling with Laminar is confined to a few of these components, which treat Laminar as a black box, only reading traces and spans from it.

### Poller

The poller is a background service that brings traces from Laminar into Tripwire. It periodically checks Laminar for finished traces every 10 seconds. It only takes a trace once 15 seconds have passed since the trace ended. The reason for this is that Laminar's SDK, the library a developer adds to their AI app's code to record traces, sends a trace's steps in batches. As a result, some steps can arrive after a trace has ended. In order for the judge to see the whole trace, the 15-second wait is crucial.

The poller saves a short record of each trace to the database. The full steps stay in Laminar. The poller then gathers all active signals along with their respective filters. Next, it checks to see whether a given trace passes a signal's filters. Finally, if a trace passes, then it adds a run to the database. The runner can pick up those runs next.

The poller's design involves three tradeoffs. First of all, the poller saves a short record, not the whole trace. The advantage is that Tripwire's database uses less storage since the trace data is not fully duplicated. The downside is that the runner must fetch the trace's steps from Laminar each time it judges a trace. This means that Tripwire is dependent on Laminar's performance. If Laminar is slow or down, the judging can be delayed. Secondly, filters are only checked once, when a trace first arrives. The poller then decides which signals will judge a trace, and that decision never changes. This enables Tripwire to avoid unneeded LLM calls. However, this prevents old traces from being judged by new or edited signals since Tripwire has no backfill feature. Lastly, Tripwire is not notified when a new trace arrives in Laminar. Instead, the poller must repeatedly ask Laminar about finished traces every 10 seconds. This lets Tripwire integrate itself with Laminar as it is, without changing any of Laminar's code. Also, nothing is lost if the poller goes down since it picks up from the newest trace saved in Tripwire's database. However, traces take 15 to 25 seconds to reach Tripwire.

### Runner

The runner is a background service that judges traces. It works on up to four runs at once. This is possible since each of its four threads can take one run from the database. When a thread takes a run, the run is locked so no other thread can grab it.

The runner evaluates a trace in three main parts. It first fetches the trace's steps from Laminar, along with up to five earlier exchanges from the same conversation. It then asks an LLM judge whether the trace shows the problem described by the signal's instructions. The judge must cite the steps its findings are based on, and findings without real evidence are dropped. Finally, the runner saves the judge's findings to the database, and each of them becomes an event.

If the runner fails to successfully judge a trace, then the run goes back to the database queue and is retried later. A single run gets only three tries, and the wait time increases after each failure. The longest wait is 5 minutes. In the case of a problem outside of a run, like an outage or a missing API key, the run doesn't use up a try. The run is marked as failed once all tries are used up or 24 hours after it was created. Some problems, like the trace being too long for the model, fail right away, since retrying wouldn't help.

The runner's design involves three tradeoffs. To start, the judge must cite evidence for each finding. Findings that don't point to real steps in the trace are dropped, so every saved finding can be quickly checked by a person. However, some real problems may also get ignored, since the judge can still mislabel or leave out its evidence. Another tradeoff is that the judge can only see up to five earlier exchanges. Additionally, each one is shortened to include only the user's message, the agent's reply and tools called. This gives the judge enough context for problems that encompass several messages, while keeping the prompt small and costs down. However, the judge still does not have full context and can't verify details that were left out. The last tradeoff is retrying instead of failing right away. Temporary problems, like a timeout or OpenAI briefly going down, don't lose any work, since the trace can still get judged once the service recovers. The downside is that findings can arrive minutes or even hours late. Each failed try can also cost tokens, so one run may be paid for more than once.

### Clusterer

As the runner produces new events, the clusterer uses a fast, low-cost model<sup><a href="#note-clusterer-models" id="ref-clusterer-models">1</a></sup> to summarize each event and why the Signal generated it. It then groups events whose summaries are similar enough to form clusters of related events. Whenever a new cluster forms, the notifier reports the cluster in Slack. The clusterer also uses the database as a queue, and up to 50 new summaries are generated with every 10-second pass. If any step fails during a pass, it runs again on the next pass.

**Preparing events**

[Laminar's documentation](https://laminar.sh/docs/signals/clusters) describes a cluster as "a group of signal events whose summaries are semantically similar," and we take the same approach. To do that, a vector embedding is calculated for each new summary. An embedding is a numerical representation of a piece of text and that numerical representation (1,536 numbers per summary) carries the text's meaning. Calculating the distance between two embeddings gives a good idea of how semantically similar they are.

By embedding summaries instead of the judge's findings, the summary text is general enough that events with the same cause end up close together. The summarizer's system prompt directs the LLM to lead with what went wrong and to leave out names, IDs, amounts and dates, so that clusters don't form around them. It also has the LLM list the specifics involved (items, places, tools, errors) separately, but doesn't include them in the embedding; the list is only used by the namer later. The goal is to only use those details in the name if most events in the cluster share them.<sup><a href="#note-namer-rule" id="ref-namer-rule">2</a></sup>

![One real event from a benchmark run. The judge's finding begins: the booking result lists the reservation date as 2027-07-17, but the assistant stated July 16, 2027. A fast, low-cost LLM summarizes it: the assistant reports the requested date instead of the booking tool's confirmed date, misrepresenting when the campsite is reserved. The dates are left out of the summary; the specifics it names (the booking tool and the park) go into a separate details list that is not embedded. An embedding model turns only the summary into a vector of 1,536 numbers.](../../assets/clusterer-prepare.svg)

**Figure 1:** Preparing an event, shown with one real event from a benchmark run.

**Grouping events**

After events are embedded, the clusterer adds events to existing clusters if their vector embeddings are close enough (within 0.24 of the nearest cluster's center); otherwise the events join the pool. After this, the clusterer checks if there are 3+ semantically similar events from at least 2 different conversations in the pool, all from the last 14 days. If so, it forms a cluster. It requires multiple events across conversations because two similar events can simply be a coincidence, and a single conversation with repeated events does not indicate a pattern across users. To settle on the 0.24 threshold distance, we tested thresholds from 0.18 to 0.30 on our synthetic benchmark (see [How Do We Know It Works?](#how-do-we-know-it-works)) and picked the lower end of the best-scoring range, weighing purity twice as much as completeness. This is because a cluster that mixes several problems is worse than one problem getting split into multiple clusters.

![What happens to an event's vector. If it is within 0.24 of a cluster's center, it joins the nearest cluster, the cluster's center moves to the average of its members, and the cluster is renamed by a stronger LLM if it has doubled in size. Otherwise the event waits in the pool. When 3 or more similar events from 2 or more conversations are waiting, they become a new cluster, which the stronger LLM names; if not, they keep waiting and are checked again on the next pass. To name or rename a cluster, the LLM reads the summaries and details of the cluster's members, both written in the summarize step. For example, the event from the previous figure ended up in a new cluster named "Requested Dates Reported Instead of Confirmed Bookings".](../../assets/clusterer-group.svg)

**Figure 2:** Grouping events: join the nearest cluster, or wait in the pool.

Tripwire adds incoming events to existing clusters first instead of re-clustering every pass to keep clusters stable over time. If Tripwire re-clustered on every pass, there would be no guarantee that a cluster that a developer is investigating would be there the next time they look. The downside of never re-clustering is that two clusters with the same issue can never merge; they can just continue to grow side by side. In [one benchmark run](#how-do-we-know-it-works), the wrong-date bug was split almost evenly across two Issues clusters, formed two minutes apart:

* "Booking Confirmations Contradict Returned Reservation Dates" (12 events)
* "Campsite Booking Dates Reported One Day Early" (10 events)

Whenever a new cluster forms, the clusterer makes another LLM call, this time to a stronger model, to give the cluster a name. We found that a cheaper model invented details that didn't match the cluster's events. Renaming a cluster whenever it doubles in size allows the cluster's name to be reassessed more frequently while it's still small and newly added events have a greater impact on the cluster's center. Since we use a stronger LLM to name clusters and the meaning of clusters becomes increasingly stable over time, reassessing cluster names every time an event is added would be impractical and wasteful.

The clusterer's [main limitations](#future-work) are that clusters never merge and that clusters can form around specific items. The summarizer is allowed to include specific item names, since sometimes a specific item or product, for example, is related to the root cause of an issue, even though this splits one problem into several clusters when the item isn't the cause. The test runs on [τ-bench retail traffic](#how-do-we-know-it-works) produced about 25 clusters per run for Intent, a Signal that records what the user was trying to do, compared to Laminar's 7.5, and most of their names mentioned a specific product.

**Notes**

1. <span id="note-clusterer-models"></span>Summaries use OpenAI's gpt-6-luna, embeddings use text-embedding-3-small (1,536 dimensions), and cluster names use gpt-6.1-sol. <a href="#ref-clusterer-models" aria-label="Back to text">↩</a>
2. <span id="note-namer-rule"></span>The namer is shown the summaries and details of the members closest to the cluster's center (plus the farthest members, for larger clusters). It mentions a specific item, place, tool or error only if more than half of those members involve it. <a href="#ref-namer-rule" aria-label="Back to text">↩</a>

### Notifier

The notifier is a background service that sends Slack alerts. Every 15 seconds, it checks the database for new clusters and new critical events. Each new cluster triggers an alert. However, a critical event only triggers one if it's the first in its cluster. Any later critical events in that cluster are skipped as repeats. Sometimes, an alert fails to send, such as when Slack is down. In that case, the notifier tries again later. Once Slack is back, it also posts a note saying how many alerts were missed.

The notifier's design involves three tradeoffs. First, the notifier might crash while sending an alert. If so, it can't tell whether Slack received it. To be safe, it sends the alert again after it restarts. As a result, an alert can occasionally arrive twice. This was deemed to be acceptable because missing a critical alert is worse than getting a duplicate. Second, once a cluster has had one critical alert, the notifier skips alerts for any later critical events in that cluster. This keeps Slack from filling up with alerts about the same problem. Otherwise, too many alerts could overwhelm a team, and important ones may get missed. However, the downside is that Slack won't show when a problem keeps happening or grows. Instead, teams have to check the dashboard or use the MCP server for that. Finally, the notifier can only skip a repeat once it knows the event's cluster. So, it waits up to 60 seconds for the clusterer to assign the event to a cluster. Also, the clusterer may get stuck. In that case, the notifier sends the alert anyway once the 60 seconds are up. However, without knowing the cluster, that alert may be a repeat.

### API and MCP (not a worker)

## Infrastructure

Tripwire requires its own services, its trace ingestion engine, and a PostgreSQL database to run. Tripwire's CLI streamlines deployment of all three onto the team's own AWS account using Terraform. `tripwire init` asks for a region, a domain, and email addresses for alerts and to log in with. `tripwire deploy` builds the deployment on AWS from those answers.

### ECS on Fargate

Because Tripwire's backend is one codebase made of five programs, we made the decision to package it as one image and run each program as its own service on ECS on Fargate. Each service starts from the same image with a different start command. Running them separately allowed us to size and scale each on its own without changing the others. ECS on Fargate, AWS’s container orchestration service, also allows these services to run without servers for teams to manage. 

Packaging the codebase as one image instead of multiple and choosing ECS on Fargate came with tradeoffs. Every service carries the whole codebase and all its dependencies, even the ones an individual service never uses. Since all the services run from the same image, every deploy also restarts all five of them. This includes when only one changed. Fargate also changes a task's IP every time it restarts, meaning we also made the decision to include a load balancer for a fixed address. We accepted these in exchange for services that run and fail independently, always stay on the same version, and need no servers to manage.

### Inheriting Laminar

Tripwire builds on Laminar's open-source trace ingestion and storage, so every deployment includes Laminar and its components. Laminar itself consists of its own codebase backed by four third-party services. Laminar ships its codebase as two separate images, one for its app-server and one for its frontend. Since Tripwire already runs on ECS on Fargate, we run Laminar's two images as two more ECS services.

The third-party services are PostgreSQL, ClickHouse, Quickwit and Valkey. We run ClickHouse, Quickwit and Valkey from their official images on a single EC2 instance. The instance only runs the programs and doesn't hold their data, which matters most for ClickHouse as it serves as the trace database. ClickHouse and Quickwit write their data to a separate mounted EBS disk, which survives if the instance crashes or is replaced. In exchange, the disk has a fixed size, requiring teams to enlarge it by hand as it fills.

### Shared PostgreSQL on RDS

Tripwire and Laminar both use PostgreSQL. For this reason, we use one RDS instance to run both our databases. Sharing one instance keeps the deployment smaller, but it ties the two systems together. The instance failing stops both, and heavy load from one slows down the other. We accepted this because Tripwire already depends on Laminar for its traces, so it would stall while Laminar is down.

### Network, DNS, and Login

Everything runs inside one VPC. The services, the EC2 instance and RDS all stay in private subnets, while an Application Load Balancer and NAT gateway sit in public subnets. The services go through the NAT gateway when they need to reach out, such as when pulling images or making OpenAI calls.

The load balancer is the single entry point. It serves Tripwire's UI and API over HTTPS, and accepts traces over gRPC and routes them to Laminar. Route 53, AWS's DNS service, points the user's domain at the load balancer. AWS Certificate Manager provides its HTTPS certificate. Before anyone reaches the UI, the load balancer sends them through a Cognito login, and coding agents log in to the MCP server through the same user pool.

Secrets such as database passwords are generated during deployment and stored in Parameter Store, which each service reads from when it starts. Each ECS service sends its logs to CloudWatch. CloudWatch alarms watch for problems such as an unhealthy service or an expiring certificate, and SNS emails the user when one goes off.

## Challenges

A standalone LLM-monitoring product has to run on infrastructure it doesn't control, prove its judgments are good when there is no answer key, and get a new team from nothing to useful traces.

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

**Figure 3:** Where the bug turns go, for the Issues signal.

While Tripwire scored well against these metrics, it was tuned on earlier runs of the same traffic generator. The 8 runs that we used for scoring were not used for tuning, but came from the same generator, giving Tripwire a home advantage. We also ran both systems on traffic generated with τ-bench, a published benchmark for LLM agents, used only as a source of more realistic traffic. Neither system was tuned on it. Tripwire again grouped more turns into more clusters than Laminar, but without an answer key, we can't score the grouping or tell whether that's better.

These results have some known limitations. They're based on one simulated app with four planted bugs, not real user traffic. Additionally, the synthetic traffic we generated had an unrealistically high failure rate compared with chatbots in production. Finally, Tripwire flagged more of the turns with no planted bug as Issues (37% vs 29%). Because the scores only count turns with a planted bug, these extra flags didn't lower Tripwire's scores.

**Notes**

1. <span id="note-purity-completeness"></span>Purity and completeness are BCubed precision and recall (extended BCubed, Amigó et al. 2009). <a href="#ref-purity-completeness" aria-label="Back to text">↩</a>
2. <span id="note-per-finding"></span>Counting each Tripwire finding separately, instead of each flagged turn, gives 0.56, still well ahead of Laminar's 0.32. <a href="#ref-per-finding" aria-label="Back to text">↩</a>

### Onboarding: From First Project to First Trace

Initially we imagined Tripwire's UI to be primarily focused on Signals and Clustering information. If users wanted to look at traces, add team members, or create workspaces and projects then they'd be directed to the UI that open-source Laminar provides. We found that this back and forth between UIs was not only confusing for everyone using Tripwire but also not very user friendly. Instead we decided to build all the integral parts that our users would need within the Tripwire UI itself.

Aside from rebuilding parts of the UI to our liking, we knew we didn't want to access Laminar's internals directly to safeguard ourselves against future framework updates so we worked with their existing API as much as we could, while creating workarounds when we needed specific capabilities.

(this is what claude is suggesting for paragraph 2 wording instead of what I have - feel free to choose which one makes most sense to you - claude literally HATES it lol)
Aside from rebuilding parts of the UI to our liking, we also hid Laminar from users entirely. Laminar has no public API for creating projects or keys, so Tripwire's backend signs in to Laminar with its own account and calls the same internal routes Laminar's UI uses. Users never get a Laminar account. Because these routes can change between releases, each deployment pins a specific Laminar version

We took inspiration from Raindrop and Laminar Cloud's onboarding process, and so we reduced the initial onboarding process to 3 simple steps that users can follow to set up any project they create.

**1. Name the Project:** after picking a name, Tripwire talks directly to Laminar asking it to create the project and to generate two keys for it, a data-ingest-key used by anyone to send traces to a project and a read-access-key which is used by Tripwire to read traces when it needs to. Tripwire then encrypts/decrypts the keys as needed when it needs to talk to Laminar. Laminar verifies these keys before accessing or modifying any trace data. The data-ingest-key along with Tripwire's domain URL are supplied to the user as configuration settings.

**2. Copy Shell command:** user copies the command into their terminal window which runs a script calling `/api/connect/mcp`, a public route that installs the configurations for accessing Tripwire's MCP server with Claude Code, Codex, and Cursor. (See MCP section for full details and inner workings). The script also installs two skills that these agents can use to interact with Tripwire from this point forward.

**3. Copy Setup Prompt:** the user copies a short prompt from the setup page and gives it to their coding agent. The prompt tells the agent to use the `tripwire-setup` skill to add Tripwire's SDK to the AI application whose traces they want to track. The skill works in 5 phases: (1) The agent explores and tries to make sense of the codebase, (2) The agent makes a plan and gets approval from the user for any unclear questions about the codebase, (3) The agent edits the codebase, adding the SDK code for where a trace starts, where the tool-call functions reside, adds metadata functions, etc., (4) The agent informs the user on how to verify that traces are arriving in the correct shape, and (5) The agent reports changes made to the codebase, and how to ship it to production. (read the skills section for more details)

The fourth phase (verification), is very important because agents can sometimes misunderstand the codebase, so we always recommend manually testing the app once the SDK setup is complete by sending some trace data and verifying that the trace inputs, outputs, and tool calls are getting properly recorded in Tripwire under the `traces` tab.

Once Tripwire is on AWS, this process of creating the first project and receiving traces can take well under 5 minutes by following the project instructions and instrumenting a coding agent to set it up.

## Future Work

TODO: What we would build next.
