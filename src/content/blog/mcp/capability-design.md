---
title: "Resources, prompts and tools in an MCP application"
description: "Follow a document lookup from advertised capabilities to a response the host can use."
category: "mcp"
---

## Pick the primitive by its role

A transcript with a stable address fits a resource. A reusable meeting-summary template fits a prompt. Searching transcripts with a text query fits a tool because the server must compute a result from arguments. A single server can expose all three. The host decides what is available to the model and what the user can invoke through the interface. The server still enforces access to the underlying records.

Suppose a host connects to a meeting service. During initialization the parties negotiate protocol details and advertise supported capabilities. A client that wants tools can then list the available definitions. The result is metadata describing operations. Listing tools does not execute a meeting lookup or add all meeting contents to the conversation.

## Separate identity from display text

A tool response can supply a short human-readable excerpt plus a stable transcript identifier. A title such as “Weekly review” is ambiguous when several meetings share it. Later calls can read the exact record using the identifier. Credentials and authorization determine whether that read succeeds. A stable identifier is useful for addressing a record but should never function as proof that the requester owns it.

## A connection can fail at several levels

A connection loss makes completion uncertain. An unknown method means the requested protocol operation was unavailable. An application-level error might mean the server understood the call but the transcript format was unsupported. A successful result with zero matches is different again. The host can use these differences to choose whether to retry, ask for different input or report absence of evidence.

A user cancelling a long operation needs a clear final state. Local cancellation can stop waiting without proving that a remote write was rolled back. For writes, status lookup and durable operation identity allow reconciliation. For reads, a bounded timeout and explicit cancellation help the application stop spending resources once the answer is no longer needed.
