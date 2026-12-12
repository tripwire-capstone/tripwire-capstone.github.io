---
title: Case Study
description: How we built Tripwire, from the problem it solves to the decisions behind it.
---

## Introduction

**Tripwire is an open-source, self-hosted service that detects silent failures in chat-based LLM applications.**

Tripwire analyzes each incoming trace: one user message, the LLM and tool calls the LLM application makes, and its reply. As traces come in, Tripwire surfaces silent failures, such as the LLM application ignoring the rules in its system prompt, confidently giving wrong answers, making the wrong tool call, or otherwise leaving the user frustrated.

A list of flagged traces can still overwhelm small teams, given the volume of traces LLM applications produce. Tripwire takes the next step and cuts down that review work by grouping similar failures into clusters. Instead of 200 flagged traces, for example, the team sees a handful of distinct problems with how often each one is happening. Tripwire uses a UI, Slack alert system, and an MCP server to alert the developer of these silent failures. The Tripwire CLI walks a team through a short setup and deploys everything into their own AWS account, so their traces are stored on infrastructure they control.

## Background

### Difficulties with LLM Applications

LLM applications differ from traditional software in their susceptibility to fail without throwing an exception or timing out, such as by confidently giving incorrect information or ignoring instructions. The user's request goes through, and they get a response back from the LLM application with normal latency and an empty error log. In such scenarios the user still receives a faulty response despite operational metrics looking normal.

![A visitor asks a park booking assistant to book a campsite at Yellowstone for Friday night, July 16, 2027. The assistant replies that the campsite is booked for July 16, 2027. Behind the scenes, the booking tool's result shows the booking saved for July 17. The request succeeded, latency was normal and the error log is empty, yet the visitor was told the wrong date.](../../assets/silent-failure-chat.svg)

**Figure 1:** A silent failure: the booking was saved for July 17, but the assistant told the visitor July 16, and nothing in the logs shows it.

Catching this behavior is difficult because the Large Language Models (LLMs) behind LLM applications are non-deterministic. Sending the same prompt to an LLM twice doesn't guarantee the same response or behavior. The wording in the response will most likely differ, so a failure can show up in one response and not the next. If the same inputs don't produce the same outputs, how can a developer be sure that changes to the codebase actually reduce bugs? Beyond that, how can the developer determine the exact place in the codebase causing the issue?

Plain-language responses make LLM output difficult to check with deterministic code. Developers can force the output into a fixed format, but this does not ensure that its content is correct. Traditional tests compare a function's return value to an expected result. However, LLM output varies, so there's no single expected result to compare against. Telling a correct reply from a wrong one requires understanding what it says. In practice, this relies largely on developers reading responses manually or using a technique known as LLM-as-a-judge.

### Difficulties with Traces

A chat-based LLM application's actions are recorded as traces, which are needed for the debugging process. Tripwire adopts [Hamel Husain and Shreya Shankar](https://hamel.dev/blog/posts/evals-faq/#q-what-is-a-trace)'s definition: a trace is the complete record of everything that happens between a user's prompt and the final response. This includes every step, tool call, and inputs and outputs taken by the LLM application. Tripwire expects each trace to cover one turn, which is one user message, the LLM and tool calls the LLM application makes, and its reply. A session groups all of the traces of one specific chat conversation.

Teams check their LLM applications with offline evals and online evals (also called monitoring). Offline evals work like unit tests for an LLM application. A team takes a set of example inputs and defines what a good response looks like for each one. This method only covers cases the team thought to include, however. Online evals check traces from real traffic. Monitoring real production traces allows teams to catch cases they previously didn't consider.

AI observability platforms such as Braintrust and Laminar make it easy to collect production traces. However, this may leave teams with more than they can read. As Laminar's own team [puts it](https://news.ycombinator.com/item?id=50154029), "You can end up paying to store traces that nobody has time to read or extract value from." [Husain and Shankar](https://hamel.dev/blog/posts/evals-faq/#q-how-much-of-my-development-budget-should-i-allocate-to-evals), for example, report spending "60-80% of our development time on error analysis and evaluation" in their projects.

A team can streamline this process by automating monitoring through an LLM-as-a-judge approach. Instead of developers reading every trace, an LLM reads and grades them. Doing so still creates an over-abundance of flags with many describing the same underlying failure. Some observability platforms are beginning to go further with this, grouping similarly flagged failures into a handful of distinct problems.

## Existing Solutions

Many commercial and open-source tools monitor LLM applications in production. Most record traces, and some also flag failing traces and group similar failures together. In our research in this area, we've found that those detection features are usually closed-source. Managed services such as Raindrop keep their monitoring closed-source, while open-core platforms such as Laminar keep these features closed-source and behind an enterprise license.

### Open Source Solutions

Laminar is an open-source tracing platform for both chat-based LLM applications and AI agents. Its Signals feature lets a team describe a problem in plain language. Laminar then checks every trace for it, groups the matching events and sends Slack or email alerts. Laminar is open core, however: the self-hosted open-source version leaves out Signals, event clusters and Slack alerts.

### Managed Services

Raindrop is a managed service built specifically for monitoring LLM applications and AI agents. It uses small trained classifiers to detect problems such as task failures, user frustration and refusals. It then groups them into issues and alerts the team. It's one of the more complete products in this space, and its newer releases aim to propose and check fixes automatically. It's a closed, hosted platform, so a team's conversations are sent to and stored by Raindrop.

## Introducing Tripwire

### Where Tripwire Fits

Tripwire detects and groups silent failures while storing all trace data in a team's own AWS account. LLM observability platforms offer similar features, but not as open-source code that a team can self-host. Because Tripwire is open source and self-hosted, teams can detect and group failures without an enterprise license and without a vendor storing their users' conversations. The only outside service Tripwire calls is OpenAI's API, using the team's own key. This ownership matters when conversations contain sensitive user information. Because the detection code is open, teams can also inspect and modify how failures are detected and grouped to suit their LLM application.

Self-hosting has its own costs. The team runs the AWS infrastructure and is responsible for its maintenance and reliability. Tripwire has a CLI to handle deployment, but a managed service remains simpler for teams that would rather not run infrastructure at all.

### From Signals to Clusters

Tripwire borrows two terms from Laminar and Raindrop. A signal ([Laminar](https://laminar.sh/docs/signals/introduction), [Raindrop](https://www.raindrop.ai/docs/platform/signals)) is a failure definition written by the developer in plain language. An LLM evaluates every trace against each signal. A cluster ([Laminar](https://laminar.sh/docs/signals/clusters)) is a group of similar flagged traces within one signal.

A developer begins by writing a Signal, which runs on each new trace. For example, a team could create a "User Friction" Signal from Tripwire's built-in Friction Detector template, which gives the instruction "Analyze this session for signs of user frustration or friction. Look for confusion, repeated attempts, or poor user experience." As traces come in, an LLM judge reads each one against this instruction and records each failure it finds in that trace as one or more events, with each event holding a short description, a severity level, and the offending parts of the trace.

Events alone are enough to surface silent failures, but a busy LLM application can still produce more than a team can sift through. Tripwire addresses this issue by grouping similar events into clusters. Each cluster gets a name that reflects its events, and a count of the events and conversations it covers. Teams are then able to see a short list of distinct problems and how often each one happens.

### Getting Started

A team sets up Tripwire by deploying it to their AWS account and adding our SDK to their LLM application. Tripwire's CLI handles the deployment by building Tripwire in the team's account. Tripwire offers an agentic option that hands the SDK setup to the team's coding agent ([see Onboarding](#onboarding-from-first-project-to-first-trace)).

### A Closed Loop

Once Tripwire has received traces and formed clusters, its UI provides the information needed for a team to begin addressing the surfaced silent failures. Tripwire also uses webhooks through Slack to alert the team when a critical failure first appears in a cluster or when a new cluster forms. These alerts come with information such as the cluster's name, the number of events in the cluster, and how many conversations the cluster covers.

Tripwire also provides an MCP server that gives teams the opportunity to ask their coding agents for updates on clusters and suggestions for codebase fixes. The server gives the developer's agent the biggest clusters and each cluster's failing traces when the developer asks. The agent then follows Tripwire's investigation skill, installed by the same setup command, to find the code responsible. It proposes the smallest fix but implements no changes until the developer agrees. Once a fix ships, every new trace is still judged against every active Signal, so the team can see whether the targeted cluster stopped growing, and whether the change caused a regression with other clusters growing or new ones forming.

## How We Built Tripwire

### Laminar as the Trace Ingestion

Tripwire at its core is meant to assist in surfacing silent failures with its open-source Signals and clustering. To begin doing so, Tripwire first requires a way to receive and store traces at production volume, which is what an LLM observability platform provides. The option existed for us to build one from scratch, but this required building a large system of its own, unrelated to the problem we set out to solve. With this in mind, we made the decision to build Tripwire on top of Laminar's open-source LLM observability platform that already handles trace ingestion and storage.

Building on Laminar came with tradeoffs. Tripwire manages Laminar projects and keys through Laminar's internal routes, and reads traces with queries written against Laminar's storage tables. Both can change between releases, so each deployment pins a specific Laminar version. A new Laminar release never breaks Tripwire on its own, but staying current with Laminar means testing Tripwire against each new version and updating it where needed. It also means every deployment has to run Laminar alongside Tripwire (see [Inheriting Laminar](#inheriting-laminar)).

Building on Laminar also gave us a point of comparison. Because Tripwire takes in traces the same way Laminar does, we could send the same test traffic to Laminar Cloud (the hosted version of Laminar with closed-source Signals and clustering) and compare the results directly (see [How Do We Know It Works?](#how-do-we-know-it-works)).

### Tripwire's Backend: Workers and a Shared Database

Tripwire's backend runs as five services: four workers, background programs that each handle one stage of processing a trace, and an API that serves the dashboard and the MCP server. Tripwire's coupling with Laminar is confined to a few of these components, which treat Laminar as a black box, only reading traces and spans from it.

### Poller

The poller is a background service that brings traces from Laminar into Tripwire. Since Laminar doesn't notify Tripwire when new traces arrive, the poller has to look for them itself. It periodically checks Laminar for finished traces every 10 seconds. Polling lets Tripwire integrate with Laminar as it is, without changing any of Laminar's code. It also makes the poller safe to restart. If it goes down, nothing is lost. Once it's back, it picks up from the newest trace saved in Tripwire's database.

![Every 10 seconds, the poller reads new traces from Laminar that finished at least 15 seconds ago. For each trace, it checks which signals' filters match. It saves the traces and one pending run per matching signal to Postgres together, in one step. The runner then picks up those pending runs.](../../assets/poller.svg)

**Figure 2:** The poller: from finished traces in Laminar to pending runs in the database.

Each trace must sit for 15 seconds after it ends before the poller takes it. The reason for this is that Laminar's SDK, the library a developer adds to their LLM application's code to record traces, sends a trace's steps in batches. As a result, some steps can reach Laminar after a trace has ended. In order for the judge to see the whole trace, the 15-second wait is crucial. Together with polling, however, it means traces take 15 to 25 seconds to reach Tripwire.

Rather than copying traces, Tripwire leaves them in Laminar. The poller saves a short record of each trace to the database. The full steps stay in Laminar. The advantage is that Tripwire's database uses less storage since the trace data is not fully duplicated. The downside is that the runner must fetch the trace's steps from Laminar each time it judges a trace. This means that Tripwire is dependent on Laminar's performance. If Laminar is slow or down, the judging can be delayed.

Once a trace is saved, the poller gathers all active signals along with their respective filters. Next, it checks to see whether a given trace passes a signal's filters. Finally, if a trace passes, then it adds a run to the database. The runner picks up those runs later.

Filters are only checked once, when a trace first arrives. At that point, the poller decides which signals will judge a trace, and that decision never changes. This enables Tripwire to avoid unneeded LLM calls. However, this prevents old traces from being judged by new or edited signals, since Tripwire has no backfill feature.

### Runner

The runner is a background service that judges traces. It works on up to four runs at once. This is possible since each of its four threads can take one run from the database. When a thread takes a run, the run is locked so no other thread can grab it.

The runner evaluates a trace in three main parts. First, it fetches the trace's steps from Laminar and collects up to five earlier exchanges from the same conversation. It then asks an LLM judge whether the trace shows the problem described by the signal's instructions. Finally, the runner saves the judge's findings to the database, and each of them becomes an event.

![The runner has 4 threads. Each thread claims one pending run from Postgres and holds it for 3 minutes. It reads the trace's steps from Laminar, asks the LLM judge at OpenAI, and writes the result and any events back to Postgres. A run goes from pending to running, then to done. On an error, it goes back to pending and is retried later. It is marked failed when it runs out of tries, or at once when the error can't be retried.](../../assets/runner.svg)

**Figure 3:** The runner: judging a run, and the statuses a run goes through.

Before anything is saved, though, the judge must cite evidence from the trace. As a result, every saved finding can be quickly checked by a person. The problem with this is that some real issues may get dropped, since the judge can still mislabel or leave out its evidence.

The judge also doesn't see the whole conversation. It can only see up to five earlier exchanges. Additionally, each one is shortened to include only the user's message, the LLM application's reply and tools called. Sending the whole conversation would give the judge full context. However, long conversations would make every call expensive. Instead, this limit gives the judge enough context for problems that encompass several messages, while keeping the prompt small and costs down. The downside is that the judge can't verify details that were left out.

Sometimes, the runner is unable to successfully judge a trace. When that happens, the run returns to the database queue and is retried later. This way, a temporary problem doesn't cause work to be lost. For instance, a request to a model provider might time out. In that case, the run stays in the database. Once the service recovers, the runner tries again.

Each run gets three tries. After each failure, the runner waits a little longer before trying again, up to 5 minutes. Outages and missing API keys don't count as a try, since the run itself isn't the problem. The run is marked as failed once all tries are used up or 24 hours after it was created. Some runs fail right away, like when the trace is too long for the model. Retries also have costs. First, findings can be delayed by minutes or even hours. Second, a failed try can still use tokens. That means one run can cost more than expected.

### Clusterer

As the runner produces new events, the clusterer uses a fast, low-cost model<sup><a href="#note-clusterer-models" id="ref-clusterer-models">1</a></sup> to summarize each event and why the Signal generated it. It then groups events whose summaries are similar enough to form clusters of related events. Whenever a new cluster forms, the notifier reports the cluster in Slack. The clusterer also uses the database as a queue, and up to 50 new summaries are generated with every 10-second pass. If any step fails during a pass, it runs again on the next pass.

**Preparing events**

[Laminar's documentation](https://laminar.sh/docs/signals/clusters) describes a cluster as "a group of signal events whose summaries are semantically similar," and we take the same approach. To do that, a vector embedding is calculated for each new summary. An embedding is a numerical representation of a piece of text and that numerical representation (1,536 numbers per summary) carries the text's meaning. Calculating the distance between two embeddings gives a good idea of how semantically similar they are.

By embedding summaries instead of the judge's findings, the summary text is general enough that events with the same cause end up close together. The summarizer's system prompt directs the LLM to lead with what went wrong and to leave out names, IDs, amounts and dates, so that clusters don't form around them. It also has the LLM list the specifics involved (items, places, tools, errors) separately, but doesn't include them in the embedding; the list is only used by the namer later. The goal is to only use those details in the name if most events in the cluster share them.<sup><a href="#note-namer-rule" id="ref-namer-rule">2</a></sup>

![One real event from a benchmark run. The judge's finding begins: the booking result lists the reservation date as 2027-07-17, but the assistant stated July 16, 2027. A fast, low-cost LLM summarizes it: the assistant reports the requested date instead of the booking tool's confirmed date, misrepresenting when the campsite is reserved. The dates are left out of the summary; the specifics it names (the booking tool and the park) go into a separate details list that is not embedded. An embedding model turns only the summary into a vector of 1,536 numbers.](../../assets/clusterer-prepare.svg)

**Figure 4:** Preparing an event, shown with one real event from a benchmark run.

**Grouping events**

After events are embedded, the clusterer adds events to existing clusters if their vector embeddings are close enough (within 0.24 of the nearest cluster's center); otherwise the events join the pool. After this, the clusterer checks if there are 3+ semantically similar events from at least 2 different conversations in the pool, all from the last 14 days. If so, it forms a cluster. It requires multiple events across conversations because two similar events can simply be a coincidence, and a single conversation with repeated events does not indicate a pattern across users. To settle on the 0.24 threshold distance, we tested thresholds from 0.18 to 0.30 on our synthetic benchmark (see [How Do We Know It Works?](#how-do-we-know-it-works)) and picked the lower end of the best-scoring range, weighing purity twice as much as completeness. This is because a cluster that mixes several problems is worse than one problem getting split into multiple clusters.

![What happens to an event's vector. If it is within 0.24 of a cluster's center, it joins the nearest cluster, the cluster's center moves to the average of its members, and the cluster is renamed by a stronger LLM if it has doubled in size. Otherwise the event waits in the pool. When 3 or more similar events from 2 or more conversations are waiting, they become a new cluster, which the stronger LLM names; if not, they keep waiting and are checked again on the next pass. To name or rename a cluster, the LLM reads the summaries and details of the cluster's members, both written in the summarize step. For example, the event from the previous figure ended up in a new cluster named "Requested Dates Reported Instead of Confirmed Bookings".](../../assets/clusterer-group.svg)

**Figure 5:** Grouping events: join the nearest cluster, or wait in the pool.

Tripwire adds incoming events to existing clusters first instead of re-clustering every pass to keep clusters stable over time. If Tripwire re-clustered on every pass, there would be no guarantee that a cluster that a developer is investigating would be there the next time they look. The downside of never re-clustering is that two clusters with the same issue can never merge; they can just continue to grow side by side. In [one benchmark run](#how-do-we-know-it-works), the wrong-date bug was split almost evenly across two Issues clusters, formed two minutes apart:

* "Booking Confirmations Contradict Returned Reservation Dates" (12 events)
* "Campsite Booking Dates Reported One Day Early" (10 events)

Whenever a new cluster forms, the clusterer makes another LLM call, this time to a stronger model, to give the cluster a name. We found that a cheaper model invented details that didn't match the cluster's events. Renaming a cluster whenever it doubles in size allows the cluster's name to be reassessed more frequently while it's still small and newly added events have a greater impact on the cluster's center. Since we use a stronger LLM to name clusters and the meaning of clusters becomes increasingly stable over time, reassessing cluster names every time an event is added would be impractical and wasteful.

The clusterer's [main limitations](#future-work) are that clusters never merge and that clusters can form around specific items. The summarizer is allowed to include specific item names, since sometimes a specific item or product, for example, is related to the root cause of an issue, even though this splits one problem into several clusters when the item isn't the cause. The test runs on [τ-bench retail traffic](#how-do-we-know-it-works) produced about 25 clusters per run for Intent, a Signal that records what the user was trying to do, compared to Laminar's 7.5, and most of their names mentioned a specific product.

**Notes**

1. <span id="note-clusterer-models"></span>Summaries use OpenAI's gpt-6-luna, embeddings use text-embedding-3-small (1,536 dimensions), and cluster names use gpt-6.1-sol. <a href="#ref-clusterer-models" aria-label="Back to text">↩</a>
2. <span id="note-namer-rule"></span>The namer is shown the summaries and details of the members closest to the cluster's center (plus the farthest members, for larger clusters). It mentions a specific item, place, tool or error only if more than half of those members involve it. <a href="#ref-namer-rule" aria-label="Back to text">↩</a>

### Notifier

The notifier is a background service that sends Slack alerts. Every 15 seconds, it checks the database for new clusters and new critical events. Each new cluster triggers an alert. However, a critical event only triggers one if it's the first in its cluster. Any later critical events in that cluster are skipped as repeats. For example, a critical event might join a "Wrong booking date" cluster at 9:00. Since it's the first one, Slack gets an alert. If two more critical events join the same cluster at 9:05 and 9:20, neither one triggers an alert.

![Every 15 seconds, the notifier reads new critical events and new clusters from Postgres. A critical event is sent to Slack only if it is the first critical one in its cluster; repeats are skipped. A new cluster is always sent. Slack sends are retried if they fail. The notifier logs each outcome (sent, skipped or failed) back to Postgres.](../../assets/notifier.svg)

**Figure 6:** The notifier: which clusters and critical events trigger a Slack alert.

Skipping repeats keeps Slack from filling up with alerts about the same problem. As a result, important alerts are less likely to get missed. However, Slack won't show when a problem keeps happening or grows. To see that, teams have to check the dashboard or ask their coding agent through the MCP server.

To spot a repeat, the notifier first needs to know which cluster the event belongs to. So, it waits up to 60 seconds for the clusterer to decide. Because of this, a critical alert can take up to a minute longer to reach Slack.

When something goes wrong, the notifier would rather send an extra alert than miss one. Sometimes, an alert fails to send, such as when Slack is down. In that case, the notifier tries again a few times over about 40 minutes. If every try fails, the alert is counted as missed. Once Slack is back, the notifier posts a note saying how many alerts were missed.

The notifier might also crash while sending an alert. If so, it can't tell whether Slack received it. To be safe, it sends the alert again after it restarts. As a result, an alert can occasionally arrive twice. This was deemed to be acceptable because missing a critical alert is worse than getting a duplicate. Similarly, the clusterer may get stuck. In that case, the notifier sends the alert anyway once the 60 seconds are up. However, without knowing the cluster, that alert may be a repeat.

### API and MCP

The API is our fifth service. It serves the dashboard and also hosts the MCP server. 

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

### Supporting Services

The load balancer is the single entry point. It serves Tripwire's UI and API over HTTPS, and routes traces over gRPC to Laminar.

Tripwire uses Route 53 for DNS, Certificate Manager for HTTPS, Parameter Store for secrets, CloudWatch for logs and alarms, SNS to email those alarms to the team, and Cognito for login to both the UI and the MCP server.

## Challenges

A standalone LLM-monitoring product has to run on infrastructure it doesn't control, prove its judgments are good when there is no answer key, and get a new team from nothing to useful traces.

### How Do We Know It Works?

We didn't have access to a live chat-based LLM application in production with real visitors, and we couldn't reasonably generate the volume of traffic needed by interacting with an LLM application manually. Even with a live LLM application, we wouldn't know when Tripwire's flags and clusters were right without checking every conversation by hand. Therefore, to test and iterate on Tripwire, we built a synthetic traffic benchmark, which includes simulated visitors, a chat-based national-park booking LLM application, and planted bugs with an associated answer key. The answer key indicates the turn in which a bug occurred. We used the benchmark to test Tripwire's ability to flag traces and cluster related failures; it was not used to test the LLM application. The benchmark let us generate repeatable, realistic-looking traffic, which we used to iterate on Signal and cluster quality. We later ran the same benchmark against Laminar's Signals: results below; details in a deep dive *(not written yet)*.

The benchmark's answer key told us which turn each bug was planted in, enabling us to check whether Tripwire's clusters matched the planted bugs. Matching can go wrong in two ways: (1) a cluster mixes bugs, (2) a bug gets scattered. Purity guards against mixing: each grouped turn asks, "What share of the turns within my cluster, myself included, have my bug?" Completeness<sup><a href="#note-purity-completeness" id="ref-purity-completeness">1</a></sup> checks for scattering: each turn with a planted bug asks, "What share of the total turns with my bug are in my cluster?" Both are important because each metric on its own can be gamed for a favorable score. With one catch-all cluster, completeness is always perfect. With a few small clusters that contain obvious cases, purity scores high as well because everything else is left ungrouped.

Across 8 runs of 100 conversations each, both Tripwire and Laminar had a similar rate of planted-bug detection. However, Laminar had a clear lead on the party-size bug, for which both systems had the lowest detection rate (see Table 1). Both scored similarly high on purity, around 0.9, meaning that roughly 9 in 10 turns in a cluster shared the same bug. But completeness scores differed considerably (0.74<sup><a href="#note-per-finding" id="ref-per-finding">2</a></sup> vs 0.32 for the Issues signal, see Table 2), largely because Tripwire tends to group most of the turns it flags, unlike Laminar. Of the turns with a planted bug, Tripwire flagged and grouped 71% as Issues, against Laminar's 42% (see Figure 7).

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

**Figure 7:** Where the bug turns go, for the Issues signal.

While Tripwire scored well against these metrics, it was tuned on earlier runs of the same traffic generator. The 8 runs that we used for scoring were not used for tuning, but came from the same generator, giving Tripwire a home advantage. We also ran both systems on traffic generated with τ-bench, a published benchmark for LLM agents, used only as a source of more realistic traffic. Neither system was tuned on it. Tripwire again grouped more turns into more clusters than Laminar, but without an answer key, we can't score the grouping or tell whether that's better.

These results have some known limitations. They're based on one simulated LLM application with four planted bugs, not real user traffic. Additionally, the synthetic traffic we generated had an unrealistically high failure rate compared with chat-based LLM applications in production. Finally, Tripwire flagged more of the turns with no planted bug as Issues (37% vs 29%). Because the scores only count turns with a planted bug, these extra flags didn't lower Tripwire's scores.

**Notes**

1. <span id="note-purity-completeness"></span>Purity and completeness are BCubed precision and recall (extended BCubed, Amigó et al. 2009). <a href="#ref-purity-completeness" aria-label="Back to text">↩</a>
2. <span id="note-per-finding"></span>Counting each Tripwire finding separately, instead of each flagged turn, gives 0.56, still well ahead of Laminar's 0.32. <a href="#ref-per-finding" aria-label="Back to text">↩</a>

### Onboarding: From First Project to First Trace

Tripwire actively sought to avoid accessing Laminar's internals directly. We did so to safeguard ourselves from future framework updates on Laminar's side. We worked within their existing API as much as we could. To assist in the onboarding process, however, Tripwire uses Laminar's internal routes to create projects and keys on the user's behalf. We did so because Laminar's public API doesn't support either. We modeled the rest of onboarding on Raindrop and Laminar Cloud, reducing it to 3 steps that users can follow for any project they create.

**1. Name the Project:** after picking a name, Tripwire talks directly to Laminar asking it to create the project and to generate two keys for it, a data-ingest-key used by anyone to send traces to a project and a read-access-key which is used by Tripwire to read traces when it needs to. Tripwire then encrypts/decrypts the keys as needed when it needs to talk to Laminar. Laminar verifies these keys before accessing or modifying any trace data. The data-ingest-key along with Tripwire's domain URL are supplied to the user as configuration settings.

**2. Copy Shell command:** user copies the command into their terminal window which runs a script calling `/api/connect/mcp`, a public route that installs the configurations for accessing Tripwire's MCP server with Claude Code, Codex, and Cursor. (Full details of the MCP server will be in its own section *(not written yet)*.) The script also installs two skills that these agents can use to interact with Tripwire from this point forward.

**3. Copy Setup Prompt:** the user copies a short prompt from the setup page and gives it to their coding agent. The prompt tells the agent to use the `tripwire-setup` skill to add Tripwire's SDK to the LLM application whose traces they want to track. The skill works in 5 phases: (1) The agent explores and tries to make sense of the codebase, (2) The agent makes a plan and gets approval from the user for any unclear questions about the codebase, (3) The agent edits the codebase, adding the SDK code for where a trace starts, where the tool-call functions reside, adds metadata functions, etc., (4) The agent informs the user on how to verify that traces are arriving in the correct shape, and (5) The agent reports changes made to the codebase, and how to ship it to production. (More details on the skills will be in their own section *(not written yet)*.)

The fourth phase (verification), is very important because agents can sometimes misunderstand the codebase, so we always recommend manually testing the LLM application once the SDK setup is complete by sending some trace data and verifying that the trace inputs, outputs, and tool calls are getting properly recorded in Tripwire under the `traces` tab.

Once Tripwire is on AWS, this process of creating the first project and receiving traces can take well under 5 minutes by following the project instructions and instrumenting a coding agent to set it up.

## Future Work

:::note[Placeholder outline]
This section isn't written yet. It will cover these topics:

- **Expanding the MCP server:** more user-friendly outputs, such as graphs and charts, and more aids for a developer's coding agent when it investigates what Tripwire flagged.
- **Clustering:** merging near-duplicate clusters, rebuilding clusters periodically, and letting teams choose the clusterer's models in an advanced settings area.
- **Reducing Laminar coupling:** Tripwire touches Laminar in four places. Moving all trace reads into the poller would cut that to two.
:::
