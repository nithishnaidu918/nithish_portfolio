---
title: "Build a retrieval index that survives document updates"
description: "Follow a document through chunk boundaries, vector search, metadata filtering and reindexing."
category: "rag"
---

## Give every passage an identity

A document ID identifies the logical meeting. A revision identifies one version of its transcript. A chunk ID identifies a span within that revision. Keep text, timestamps and access metadata together. If a corrected sentence shifts every following character offset, an offset from an old revision is no longer a reliable citation. A citation that names both revision and span remains interpretable.

Chunk size changes the retrieval problem. Splitting “Ship on Monday if tests pass” after “Monday” loses the condition. Keeping overlapping windows helps when sentences cross boundaries, but near-duplicate chunks can occupy every top result. A parent-child strategy searches small passages and expands selected hits into surrounding context. Expansion consumes the same finite prompt budget as other evidence, so track how much space each document receives.

## Exact and approximate search

Exact vector search compares the query with every eligible vector. Approximate indexes examine fewer candidates to improve latency and can miss a true nearest neighbor. Increasing search effort generally improves retrieval coverage at additional cost. Compare approximate results with exact search on a representative sample before attributing a retrieval regression to the embedding model.

A lexical index uses terms, so identifiers and error codes can remain highly discriminative. Embeddings can recover paraphrases, while filtering by meeting ID or date narrows the candidate population. Access filtering must apply before any unauthorized content reaches model context. With very selective filters, measure recall within the eligible subset.

## Switch versions consistently

Changing an embedding model changes the coordinate system. A query vector from the new model may have the same dimension as old vectors yet produce meaningless rankings. Build a versioned replacement index, validate it using matching query embeddings and switch the query encoder and index together. Apply deletions to active indexes, caches and accessible source copies. Otherwise a stale cached passage can reappear after the primary document has been removed.
