---
title: "Trace a tool-using agent step by step"
description: "Consider a user asking for the action items from a meeting."
category: "AI Agents"
---

Consider a user asking for the action items from a meeting. The agent first needs the meeting ID. Once it has one, it can request a transcript, inspect the tool result and extract tasks with their owners. The tool result becomes an observation that informs the next decision.

## Worked example

A transcript saying that Ravi will send the slides supports a task with Ravi as owner. A suggestion to book a room has no assigned owner. An empty transcript supplies no action items. The agent can return that limited result immediately, saving an unnecessary second lookup.
