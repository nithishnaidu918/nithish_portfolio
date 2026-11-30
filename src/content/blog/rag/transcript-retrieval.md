---
title: "Find evidence in a meeting transcript"
description: "Imagine two transcript passages."
category: "RAG"
---

Imagine two transcript passages. At 10:05 Ravi suggests Friday for release. At 10:18 Mira confirms Monday. For the question “What date did the team agree on?”, retrieving only the first passage produces a plausible but misleading answer. Retrieval determines which evidence the model can actually use.

## Worked example

The decision is Monday, supported by the 10:18 passage. The earlier Friday mention explains why keyword matching alone can mislead. Neither passage names a budget approver, so the available evidence cannot identify one.
