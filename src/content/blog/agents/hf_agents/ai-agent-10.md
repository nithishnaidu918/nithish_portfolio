---
title: "From tool calls to an evaluated agent"
description: "Follow a single request through a framework, bounded execution and final-answer evaluation."
category: "agents"
---

## Which component makes the decision?

An assistant receives “Who owns the slides?” The model sees the available tool descriptions and proposes a transcript lookup. The runtime parses the proposed arguments, checks them and invokes a function. The result becomes a new observation. Only after receiving “Mira: I will send the slides” can the assistant ground its answer in Mira's commitment. A fluent answer before the lookup has a different evidential status.

A framework can represent the action as a structured function call or as code using a restricted set of tools. A workflow graph makes control flow explicit. One node can retrieve evidence, another judge sufficiency, and an edge can route an incomplete result to a revised search. Keeping a remaining-step budget in state provides a termination condition when repeated searches yield nothing new.

## Why agentic retrieval differs from a fixed pipeline

A fixed pipeline searches once for the user's question. An agent may need to resolve “the design meeting” to a meeting ID before searching its transcript. Intermediate observations determine subsequent queries. The added flexibility costs time and creates failure modes: an agent can repeatedly query the wrong meeting or ignore a useful result. Recording each query and source ID makes those failures visible.

## Evaluate the delivered answer

For a factual benchmark, extract the submitted answer in the expected format and compare it against the scoring rule. A correct lookup can still lose credit if the system submits the entire tool transcript where one name was required. Conversely, a correct guess can receive answer credit even when the trace contains no supporting evidence. Product evaluation benefits from separate measures for final correctness, valid tool use, evidence, latency and cost. A trace with timestamps and outcomes reveals which stage needs improvement.
