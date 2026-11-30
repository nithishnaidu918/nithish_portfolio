---
title: "Designing tool contracts and interpreting failures"
description: "How schemas, result types, timeouts and operation identity shape agent behavior."
category: "mcp"
---

## A tool boundary carries meaning

A tool named search accepting an unrestricted string leaves the caller guessing which corpus it searches. A meeting search tool can distinguish query text, meeting scope and maximum result count. A positive integer limit with an upper bound makes cost predictable. A documented timezone determines how the server interprets a date. Returning a stable transcript ID lets a later read use the same source even if its display title changes.

A schema can reject a string where an integer is required. It cannot establish that the requester may see a particular transcript. The server checks identity and permissions before returning content. Error messages should give the host enough information to recover without exposing another person's record.

## How the host interprets outcomes

A successful search with zero matches is an ordinary result. It supports “no matching transcript was found within this scope.” An unavailable backend leaves the existence of matches unknown. Invalid arguments justify correcting the call. An unknown method indicates that the client requested an unavailable operation. Preserving these distinctions prevents an outage from being reported as evidence that a meeting never happened.

## Repeating a request

A request ID correlates a protocol response with a request. An application-level idempotency key answers a different question: has this logical write already been applied? If a create-note request succeeds but the connection drops before the response arrives, a fresh transport request could otherwise create a duplicate. A server can persist the operation key and original result atomically. A later retry then returns the recorded result. This guarantee belongs to the application's contract and storage design.
