---
title: "Initialization, optimization and learning-rate schedules"
description: "Explain why a useful gradient can still produce unstable training."
category: "Deep learning"
---

## Keep signals alive through depth

For independent zero-mean inputs, the variance of a weighted sum grows with fan-in and weight variance. Initializing every weight identically leaves hidden units learning the same features. Random initialization breaks symmetry. Xavier initialization balances input and output scale under assumptions appropriate to roughly symmetric activations. Kaiming initialization compensates for ReLU discarding much of the input. Both are starting distributions; residual connections, normalization and data scale still affect the result.

## How optimizers remember gradients

SGD moves opposite the current gradient. Momentum accumulates a direction across steps, smoothing oscillations. Adam tracks exponential moving averages of gradients and squared gradients. Early averages are biased toward zero, so Adam corrects them using the elapsed step count. AdamW applies weight decay separately from adaptive gradient rescaling. A learning-rate schedule changes the step size over time; it cannot repair incorrect labels or a broken computation graph.

## A repeatable text training update

```python
import torch
from torch import nn

torch.manual_seed(7)
ids = torch.tensor([[1, 2], [3, 4], [1, 1], [4, 3]])
labels = torch.tensor([0, 1, 0, 1])
embedding = nn.Embedding(5, 8)
head = nn.Linear(8, 2)
params = list(embedding.parameters()) + list(head.parameters())
opt = torch.optim.AdamW(params, lr=0.03, weight_decay=0.01)
schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=30)
def objective():
    return nn.functional.cross_entropy(head(embedding(ids).mean(1)), labels)
initial = objective().item()
for _ in range(30):
    opt.zero_grad()
    loss = objective()
    loss.backward()
    nn.utils.clip_grad_norm_(params, max_norm=1.0)
    opt.step()
    schedule.step()
assert objective().item() < initial
```

This average-embedding classifier can fit the toy examples because order is irrelevant to their labels. Clipping rescales the whole gradient vector only when its norm exceeds the bound. The measured norm before clipping can reveal spikes. A tiny training set is useful for detecting disconnected parameters or reversed labels. Fitting it says nothing about performance on new documents.

For a production run, compare optimizer settings at matched numbers of updates and tokens. Doubling the batch changes gradient noise and the number of updates per epoch. An epoch-based schedule can then change two variables at once. Inspect actual step sizes and validation curves before attributing a gain to the optimizer family.
