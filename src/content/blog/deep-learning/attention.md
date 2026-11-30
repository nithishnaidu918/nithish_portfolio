---
title: "Attention and transformer text models in PyTorch"
description: "Follow queries, keys, values and a causal mask through a small language model."
category: "deep-learning"
---

## How one word selects context

A recurrent state compresses the prefix as tokens arrive. Self-attention gives each position a query and compares it with keys from eligible positions. After scaling and softmax, the resulting weights mix value vectors. If a token gives two previous positions scores of zero and log(3), their weights are one quarter and three quarters. The output is a weighted mixture of their values. Learned projections let different heads attend to different features.

Position information matters because attention over an unordered set cannot by itself identify which word came first. A causal mask prevents a next-token predictor from reading future tokens. A bidirectional encoder for completed documents may use both directions.

## A minimal causal forward pass

```python
import torch
from torch import nn

ids = torch.tensor([[4, 6, 2, 7]])
inputs, targets = ids[:, :-1], ids[:, 1:]
width, vocabulary = 16, 12
tokens = nn.Embedding(vocabulary, width)
positions = nn.Embedding(32, width)
block = nn.TransformerEncoderLayer(width, nhead=4, batch_first=True)
head = nn.Linear(width, vocabulary)

time = inputs.size(1)
state = tokens(inputs) + positions(torch.arange(time))
future = torch.ones(time, time, dtype=torch.bool).triu(1)
logits = head(block(state, src_mask=future))
loss = nn.functional.cross_entropy(logits.flatten(0, 1), targets.flatten())
```

Row zero in the attention mask blocks columns one and two. Position zero therefore predicts token 6 using token 4 alone. Position one predicts 2 from [4, 6]. The output has shape [1, 3, 12]. The four attention heads divide a width of 16 into four dimensions per head. This small CPU example has no padding and demonstrates a forward pass.

## What the rest of a block adds

A feed-forward network transforms each position's features after attention mixes information between positions. Residual connections provide a path around each transformation. Normalization stabilizes the scale of intermediate activations. Stacking blocks builds context-dependent features. Standard full attention compares every pair of positions, so its score matrix grows quadratically with sequence length. A recurrent encoder instead processes steps sequentially with a fixed-size state. These costs matter when choosing between offline document analysis and low-latency streaming.
