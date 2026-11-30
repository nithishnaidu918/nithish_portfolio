---
title: "RAG from document ingestion to a cited answer"
description: "Trace a question through indexing, search, reranking, generation and evaluation."
category: "rag"
---

## Two pipelines and one question

A user asks, “When did we decide to launch?” The answer exists in a transcript created after the language model was trained. Retrieval-augmented generation has an indexing pipeline that prepares evidence ahead of time and a query pipeline that selects evidence for the current request. Updating the index can change the answer without changing model weights.

## Build a searchable record

Parsing turns the source into text plus structure. A meeting record should preserve speaker, timestamp, meeting ID and revision. Chunking chooses the unit returned by search. A chunk containing only “Monday” is cheap to retrieve but hard to interpret. A whole meeting contains context but may crowd other evidence out of the prompt. Grouping nearby speaker turns keeps questions near their answers. Small overlaps can preserve boundary context, though excessive overlap fills search results with near duplicates.

An embedding maps a chunk into a vector. A query encoded by a compatible model can be compared with stored vectors. Changing the embedding model usually requires regenerating document vectors. Sparse retrieval scores shared words and is useful for exact ticket IDs. Dense retrieval can match paraphrases such as “ship date” and “release schedule.” Hybrid search combines these signals. Rank fusion can combine ranked lists even when their raw scores use different scales.

## Select evidence and construct context

Apply access constraints to the searchable candidate set. Retrieve a broad set cheaply, then rerank the strongest candidates with a model that reads the question and passage together. Remove duplicate spans and preserve stable source IDs. Where time determines the answer, carry chronology into the final context.

| Passage | Evidence |
| --- | --- |
| A, 10:05 | Mira proposed a Friday launch. |
| B, 10:18 | After testing, the team confirmed Monday. |

Both passages are relevant. Relevance alone does not establish which statement is final. An answer grounded in both reads “The team confirmed Monday at 10:18. Friday was an earlier proposal.” A question about the budget has no answer in either passage. An explicit insufficient-evidence response prevents a plausible guess from appearing as a meeting decision.

## Diagnose the stage that failed

If B never entered the candidate set, inspect parsing, chunking, query formulation and retrieval recall. If B was found but removed before generation, inspect reranking and the context budget. If B reached the model and it still answered Friday, inspect the prompt, ordering and evidence interpretation. Increasing model size cannot recover a deleted passage.

Recall at k measures how much labeled relevant evidence appears among the first k results. Reciprocal rank rewards an early first relevant hit. Answer correctness, evidence support and citation accuracy measure different outcomes. A correct date paired with the wrong timestamp can pass answer checking while failing citation checking. Track deletion and revision propagation so that retired documents cannot continue answering new questions.
