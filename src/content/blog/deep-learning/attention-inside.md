---
title: "Inside attention: masks, scaling and cached decoding"
description: "Implement scaled dot-product attention and test causal invariance directly."
category: "Deep learning"
---

## Why divide by the square root of head width?

If query and key components are independent with zero mean and unit variance, their dot product over d components has variance d. Large scores can push softmax into regions where nearly all weight goes to one position. Dividing by √d keeps the initial score scale more stable as width changes. Learned projections can still produce sharper or flatter distributions later.

For a two-token sequence, give each position a query, key and value. The first row of a causal attention matrix can use only the first value. The second row can combine both. A query–key similarity changes the weights, while the values contain what is mixed. Multiple heads use different projections so each can learn different relations. [Vaswani et al.](https://arxiv.org/abs/1706.03762)

## Verify causality instead of assuming it

```python
import torch
import math

torch.manual_seed(8)
tokens = torch.randn(1, 4, 8)
Wq, Wk, Wv = [torch.randn(8, 4) for _ in range(3)]
def causal(x):
    q, k, v = x @ Wq, x @ Wk, x @ Wv
    raw = q @ k.transpose(-2,-1) / math.sqrt(q.size(-1))
    future = torch.ones(x.size(1), x.size(1), dtype=torch.bool).triu(1)
    weights = raw.masked_fill(future, float("-inf")).softmax(-1)
    return weights @ v, weights

whole, weights = causal(tokens)
altered = tokens.clone()
altered[:, -1] += 200
assert torch.allclose(causal(altered)[0][:, :-1], whole[:, :-1])
assert torch.allclose(weights.sum(-1), torch.ones(1,4))
q = tokens[:, -1:] @ Wq
cached_k, cached_v = tokens @ Wk, tokens @ Wv
last = (q @ cached_k.transpose(-2,-1) / 2).softmax(-1) @ cached_v
assert torch.allclose(last, whole[:, -1:], atol=1e-6)
```

The last calculation illustrates a decoding step that already has prefix keys and values. It needs one new query row. A production cache appends only the newest projected key and value at each layer. Positions and masks must use the correct prefix offset. A padding mask answers which tokens are real; a causal mask answers which real tokens are in the future. Masking an entire query row with negative infinity makes softmax undefined, so define how empty or fully padded rows are handled.

An encoder–decoder transformer additionally computes cross-attention. Queries come from the decoder, while keys and values come from encoder outputs. Causality applies to generated target tokens. The full source may be visible when translation starts after the source sentence is complete.
