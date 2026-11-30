---
title: "Give a meeting assistant its first tool"
description: "A meeting assistant receives a question about Tuesday’s design review."
category: "MCP"
---

A meeting assistant receives a question about Tuesday’s design review. The host application has an MCP client connected to a server that exposes a `get_transcript` tool. The model can request a transcript by meeting ID. The host decides whether to run that request and passes the result back to the model.

## Worked example

For demo-01 the server might return two records with text and timestamps. An unknown ID returns a lookup failure. Returning a guessed transcript would destroy the distinction between stored evidence and generated text.
