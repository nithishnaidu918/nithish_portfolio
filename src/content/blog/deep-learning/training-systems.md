---
title: "Training systems, gradient accumulation and checkpoint recovery"
description: "Make microbatch updates equivalent to a full batch and identify the state required for resumption."
category: "Deep learning"
---

## Count valid targets before normalizing

Suppose two text microbatches contain two and six valid labels. Averaging their two mean losses gives each group half the influence. The desired token mean weights them one quarter and three quarters. Accumulate sums of losses and divide by the total number of valid targets. Identical examples, parameters and stochastic choices are required when comparing accumulated gradients to a full-batch calculation.

## Verify equality, including an uneven last microbatch

```python
import copy
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(3)
full = nn.Linear(4, 3)
micro = copy.deepcopy(full)
features = torch.randn(5, 4)
labels = torch.tensor([1, 2, -100, 0, 1])
valid = labels.ne(-100).sum()
F.cross_entropy(full(features), labels, ignore_index=-100).backward()
for x, y in zip(features.split(3), labels.split(3)):
    subtotal = F.cross_entropy(micro(x), y, ignore_index=-100, reduction="sum")
    (subtotal / valid).backward()
for left, right in zip(full.parameters(), micro.parameters()):
    assert torch.allclose(left.grad, right.grad, atol=1e-6)
```

Perform one optimizer update after all microbatches, and clip once after accumulation. With mixed precision, use a suitable autocast dtype and, where needed for FP16, a gradient scaler. Unscale before gradient clipping. Batch normalization statistics and fresh dropout masks can break exact equivalence to a single large batch even when loss weighting is correct.

## What consumes memory?

Training stores parameters, activations for backward, gradients and optimizer state. Activation checkpointing recomputes selected intermediates during backward to reduce memory. Data parallelism replicates a model across workers and combines gradients, whereas sharding partitions some of the parameters or optimizer state. Unequal per-worker token counts require careful weighting. Monitor tokens per second, effective batch size, peak memory and validation loss at matched token counts.

## Resume consistently

A useful checkpoint includes model and optimizer state, scheduler and scaler state if used, training step, random generator state and a way to reconstruct data order. A tokenizer or normalization mismatch can invalidate otherwise identical weights. Save a new checkpoint to a temporary file and publish the completed file atomically. After loading, compare evaluation outputs on fixed inputs. For exact resumption, also compare the next update; equivalent inference alone cannot detect a missing momentum buffer.
