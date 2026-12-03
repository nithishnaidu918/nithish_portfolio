---
title: "How to design an agent's state and stopping rules"
description: "Trace a bounded lookup from a user request through a tool observation to a final response."
category: "agents/hf_agents"
---

## A minimal state record

For “Who owns the slides?”, a useful state holds the original question, resolved meeting ID, evidence gathered, outstanding ambiguity and remaining tool budget. The model selects an action using this state. The host validates the proposed arguments and executes the permitted operation. A tool result is an observation about the environment. A model-generated assertion has a different origin and should remain distinguishable in the state.

Suppose a search finds two meetings called “Design review.” Choosing the first match would turn ambiguity into a silent guess. If the question supplies a date, the agent can narrow the search. If the records remain indistinguishable, returning a clarification is a valid completion.

## Routing and termination

A graph can route from resolve-meeting to read-transcript only when the ID is known. An empty search can end in an insufficient-evidence response. A transient service failure can justify a bounded retry. Repeating an identical successful lookup cannot recover information missing from that transcript. Carry the last action and outcome so the runtime can detect this loop.

Workflow nodes with explicit state are easy to inspect when the route is predictable. Open-ended tool choice helps when the next source depends on new evidence. Use the same trace vocabulary for both: requested operation, accepted arguments, observation, duration and final result. In evaluation a correct name guessed before any lookup and a correct name supported by a quotation can be distinguished even if their user-facing wording is identical.
