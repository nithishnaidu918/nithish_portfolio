---
title: "Build a next-token target in PyTorch"
description: "For token IDs [4, 8, 3, 9], a next-token training pair uses [4, 8, 3] as input and [8, 3, 9] as targets."
category: "Deep learning for text"
---

For token IDs [4, 8, 3, 9], a next-token training pair uses [4, 8, 3] as input and [8, 3, 9] as targets. Each position predicts the following token. A causal attention mask prevents positions from reading future inputs.

## Worked example

For input tokens [4, 8, 3], the target sequence is [8, 3, 9]. At the position predicting 3, the model can use 4 and 8. Allowing it to see the following input token 3 would reveal the answer during training.
