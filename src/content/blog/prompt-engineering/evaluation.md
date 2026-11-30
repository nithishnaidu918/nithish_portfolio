---
title: "Why a valid JSON answer can still be wrong"
description: "Trace prompt errors through extraction, summarization and routing."
category: "prompt-engineering"
---

## Separate representation from meaning

Suppose a meeting assistant returns an object with a speaker, a deadline and a quotation. A JSON parser confirms that the text is syntactically valid. A schema checks required fields and permitted value types. Neither check establishes that the quotation appeared in the transcript. Source-span validation can catch invented quotations. Even an exact quotation needs interpretation: “I cannot deliver Friday” contains the words “deliver Friday” while rejecting that deadline.

## Treat examples as decision boundaries

For classification, examples communicate which distinctions matter. “Could someone send the slides?” is a request, “I will send them” is a commitment and “I already sent them” is a completion report. Including all three helps when the downstream application creates tasks. Changing only the prompt wording while changing the examples and model at the same time makes it difficult to attribute a gain to any one change.

## A small error analysis

Suppose a labeled set contains 20 commitments. A prompt extracts 21 items, of which 17 match actual commitments. It missed three and introduced four false items. If a revision extracts all 20 plus ten proposals, recall improves but the task list becomes noisier. Reviewing the four original false items by category may reveal that polite requests were frequently mistaken for commitments. That evidence motivates a narrow wording change and a comparison on held-out meetings.

Use a separate policy for actions following generation. A summary displayed to a person can tolerate some variation in phrasing. An inferred deadline written to a shared calendar requires an exact date and sufficient user authority. The prompt expresses the task, while the application enforces these preconditions.
