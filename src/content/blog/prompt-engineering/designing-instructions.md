---
title: "How to design prompts that produce dependable outputs"
description: "Use task boundaries, examples, evidence and structured output to explain model behavior."
category: "prompt-engineering"
---

## Specify the decision

“Summarize this” leaves several reasonable interpretations. A project manager might want decisions, a participant might want their assignments and a reviewer might need evidence. The prompt can specify audience, permitted inputs, output fields and how to represent missing information. These choices define what a reader can rely on.

For meeting extraction, a compact contract is: “Return one record for each explicit commitment. Include task, owner, due date and supporting words. Use null for an unstated owner or date. Return an empty list when nobody commits.” Keeping the transcript in a separately identified data field helps distinguish content from instructions. The host still validates the output before acting on it.

## A worked extraction

Transcript: “Mira: I'll send the slides Friday. Ravi: Maybe we should book a room.”

```json
[{"task":"send the slides","owner":"Mira","due":"Friday","evidence":"I'll send the slides Friday"}]
```

The speaker label resolves the first-person pronoun. “Maybe we should” is a proposal without a commitment. The date remains relative because the transcript lacks a meeting date and timezone. A parser that silently invents a calendar date introduces a new error after generation.

## Zero-shot, examples and decomposition

A zero-shot prompt states the rule directly. Few-shot prompting adds a small set of input-output examples. Examples near difficult boundaries teach distinctions such as suggestion versus assignment. Repeating only easy positive cases can teach the model to always produce at least one item. A negative example shows when an empty list is correct.

For a long transcript, extraction can operate on segments followed by reconciliation. Carry speaker names and times into each segment. Reconciliation must account for later cancellations and changed owners. Independent segment summaries can each be accurate while the combined answer is stale.

## Reliability in an application

Structured output constrains the shape when supported. A schema can require an owner field but cannot prove that Mira accepted the task. Validate field types in code and compare claims against evidence. Keep prompt, model version and decoding settings together. Compare versions on the same labeled examples, counting omissions separately from invented commitments. Lower temperature can reduce variation, while factual grounding still depends on the input and the decision rule.
