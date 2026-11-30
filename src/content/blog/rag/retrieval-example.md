---
title: "Read a retrieval failure one rank at a time"
description: "A numerical walk-through of hybrid retrieval, evidence coverage and citation selection."
category: "rag"
---

## Why two retrieval systems disagree

A query mentions the ticket EM-42 and asks when rollout resumes. A keyword system ranks a ticket index first because it contains the exact identifier repeatedly. A dense retriever ranks a meeting decision first because “restart the release” resembles “resume rollout.” Neither score alone captures both signals. Reciprocal rank fusion combines ranks with a constant that controls how strongly the earliest positions dominate.

For illustration, use a constant of 10. If the decision ranks third in keyword search and first in dense search, its fused score is 1/13 + 1/11, about 0.168. If the index ranks first and tenth, it scores 1/11 + 1/20, about 0.141. The decision moves ahead. These scores rank candidates for this query. They are not probabilities that the evidence is true.

## Why a better rank may still produce a worse answer

Suppose the top decision says “resume Monday if tests pass” and the next passage says “tests failed Friday evening.” Sending the first passage alone removes the condition's outcome. A reranker scoring passages independently can overlook this dependency. Expanding to neighboring turns or retrieving the later status adds evidence. The answer can then distinguish the conditional plan from an actual resumption.

## What the evaluation numbers mean

With two labeled relevant passages and only one appearing in the first three results, recall at three is one half and precision at three is one third. If the first relevant hit is at position two, reciprocal rank is one half. Moving that hit to position one improves reciprocal rank without recovering the missing passage. For questions needing multiple facts, evidence coverage can be more informative than the first-hit statistic. Track answer-level evidence alongside retrieval metrics so a repeated copy of one passage cannot stand in for two independent facts.
