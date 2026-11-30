---
title: "Designing context for extraction, classification and summarization"
description: "Understand which prompt decisions change the information a model receives."
category: "prompt-engineering"
---

## Task, evidence and output

A classifier chooses from known labels. An extractor must recover values from a source. A summarizer compresses several facts into fewer words. Each needs a different output contract. In classification, define ambiguous label boundaries. In extraction, keep supporting spans and a representation for missing fields. In summarization, specify which facts must survive compression, such as the final owner and any condition attached to a deadline.

Consider “Ravi proposed Friday. Mira approved Monday if tests pass.” A topic summary can say that the team discussed release timing. A decision summary must preserve Monday and its condition. A task extractor has little evidence for a specific assignment. The same context can correctly produce three different answers because the requested decisions differ.

## Long inputs lose dependencies at boundaries

When a transcript exceeds the token budget, summarizing each part independently can lose changes of mind. One segment may announce Friday while a later segment revises it. Carry a structured list of proposals, confirmations and cancellations with timestamps through the merge. Retain speaker identity so a tentative suggestion from one person never becomes another person's commitment.

## Examples, decoding and assessment

Examples teach the shape and the boundary of a task. Include an empty case when an empty answer is valid. Constraining JSON output improves machine readability, but code should still check dates, enumerated labels and source spans. Low sampling temperature can reduce variation without repairing an ambiguous instruction.

Compare versions using held-out inputs, including conflicting evidence and missing values. Exact match suits normalized IDs. A factual summary needs checks for omissions and unsupported additions. A human reviewer should be able to trace each consequential field back to the original sentence.
