---
title: "Evaluate a prompt for extracting action items"
description: "A prompt for a meeting assistant needs an output contract."
category: "Prompt engineering"
---

A prompt for a meeting assistant needs an output contract. Ask for a task, owner and due date for each explicit commitment. Tell the model to leave unknown fields empty. This gives you specific behaviors to evaluate.

## Worked example

The statement that Mira will send the report Friday supplies a task, owner and relative deadline. A suggestion to revisit pricing supplies no commitment. An extractor that converts both into assignments invents work.
