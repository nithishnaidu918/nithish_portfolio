---
title: "Transfer learning, low-rank adapters and efficient attention"
description: "Derive adapter parameter counts, confirm a merge numerically and account for cached attention state."
category: "Deep learning"
---

## Adapting an existing linear layer

Let a pretrained projection have weight W of shape [out,in]. A low-rank adapter learns two smaller matrices A[r,in] and B[out,r]. Its update is (α/r)BA. Applied to a batch, this is a projection into r dimensions followed by a projection back to the output width. With equal input and output width 768 and r=8, the adapter learns 12,288 weights rather than 589,824. It still depends on the original projection and compatible model checkpoint.

Initializing B to zero makes the adapted layer reproduce the base output at the start. Initially B receives gradients while A's gradient through B is zero. Once B changes, A can learn. Freezing base parameters reduces optimizer state. Activations needed to train the adapters still consume memory.

## Train and merge a projection in PyTorch

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(4)
base = nn.Linear(8, 6, bias=False).requires_grad_(False)
A = nn.Parameter(torch.randn(2, 8) * 0.05)
B = nn.Parameter(torch.zeros(6, 2))
x = torch.randn(12, 8)
y = torch.randn(12, 6)
scale = 2.0
opt = torch.optim.Adam([A, B], lr=0.02)
for _ in range(12):
    adapted = base(x) + scale * F.linear(F.linear(x, A), B)
    loss = F.mse_loss(adapted, y)
    opt.zero_grad()
    loss.backward()
    opt.step()
with torch.no_grad():
    merged = base.weight + scale * B @ A
    separate = base(x) + scale * F.linear(F.linear(x, A), B)
    assert torch.allclose(F.linear(x, merged), separate, atol=1e-6)
```

## What dominates inference?

At generation time self-attention can cache earlier keys and values so decoding a new token need not recompute the prefix projections. Cache storage grows with batch size, layer count, sequence length, number of key/value heads and element size. Grouped-query attention shares a smaller set of key/value heads across multiple query heads. It reduces cache storage without removing the need to attend to earlier positions.

Exact tiled attention avoids materializing the full score matrix in device memory by processing blocks and maintaining normalization statistics. This changes memory traffic and intermediate storage, while full attention still considers all eligible query–key pairs. Choosing an adapter rank, cache policy or attention implementation addresses different bottlenecks. Measure peak memory and latency at the target prompt and output lengths.
