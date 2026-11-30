---
title: "How an MCP connection works from startup to a tool result"
description: "Follow one meeting lookup across the host, client, server and backing application."
category: "mcp"
---

## The participants

A host is the application the person uses. It manages the model, conversation and permission decisions. A client inside the host maintains a protocol connection to a server. The server exposes selected capabilities and can call an underlying service such as a transcript database. A model may propose a tool call, but the host controls dispatch. This distinction explains why adding a tool description alone cannot give the model database access.

## Initialization and discovery

During initialization, client and server exchange protocol information and capabilities. After initialization the client can discover tools if the server supports them. A tool definition includes a name, description and input schema. In a meeting application, get_transcript might require a string meeting_id and allow an optional start time. Required arguments and clear units reduce ambiguous calls.

Tools perform operations. Resources expose addressable content that a client can read. Prompts expose reusable message templates. A server can support a subset. For a report editor, a saved transcript can be a resource, a search function a tool and a summary format a prompt. A client should use advertised capabilities when deciding which requests to make.

## A request on the wire

After discovery, a simplified JSON-RPC request can look like this:

```json
{"jsonrpc":"2.0","id":17,"method":"tools/call","params":{"name":"get_transcript","arguments":{"meeting_id":"demo-01"}}}
```

The request ID pairs a response with the in-flight request. The server validates the arguments, checks that the current user can read the meeting and retrieves the record. Its result can contain text content. The host then decides what portion enters the model's context. An empty transcript, a denied lookup and a transport failure have different meanings and should remain distinguishable.

## Transports, state and retries

With standard input/output, a host can launch a local server process and exchange protocol messages over its streams. Diagnostic logs belong on standard error so they do not corrupt the message stream. Streamable HTTP supports connecting to a service over HTTP. Transport choice changes deployment and authentication boundaries. It does not change the meaning of the tool's arguments.

Schema validation enforces shape, while application authorization enforces access to a particular record. A well-formed meeting ID can still belong to another user. Scope credentials to the operation. A timeout on a read may justify a retry. A timeout after a write leaves its outcome uncertain, so a stable operation ID or a status check helps avoid duplicate changes. Treat returned transcript text as data throughout the conversation.
