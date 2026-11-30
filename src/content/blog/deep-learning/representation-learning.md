---
title: "Embeddings, masked prediction and contrastive learning"
description: "Derive a contrastive objective and train a dual encoder for text retrieval."
category: "Deep learning"
---

## What supervision exists without hand labels?

A causal language model predicts the next token from a prefix. A masked encoder predicts selected missing tokens from surrounding text. A contrastive encoder learns which pairs belong together. In each case the construction of the prediction problem supplies supervision. A model can exploit shortcuts in how examples were collected. If every positive pair shares a source-specific header, an encoder can learn the header rather than the intended semantics.

In a dual encoder, queries and passages map separately to vectors. After L2 normalization their dot product is cosine similarity. With B aligned pairs, multiplying the query matrix by the passage matrix transpose gives B×B scores. The diagonal gives positives; other passages are treated as negatives. Dividing scores by temperature before cross-entropy sets how strongly close rivals compete. Very small temperatures concentrate gradients on the hardest rivals.

## A minimal PyTorch text retriever

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(21)
queries = torch.tensor([[1, 2], [3, 4], [5, 6]])
passages = torch.tensor([[7, 8], [9, 10], [11, 12]])
table = nn.Embedding(13, 8)
optimizer = torch.optim.Adam(table.parameters(), lr=0.05)
def encode(ids):
    return F.normalize(table(ids).mean(dim=1), dim=-1)

for _ in range(40):
    scores = encode(queries) @ encode(passages).T / 0.15
    correct = torch.arange(queries.size(0))
    loss = (F.cross_entropy(scores, correct) +
            F.cross_entropy(scores.T, correct)) / 2
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
assert (encode(queries) @ encode(passages).T).argmax(1).tolist() == [0, 1, 2]
```

A passage that correctly answers two queries is a false negative under this simple one-positive construction. Multiple-positive loss or careful batching avoids pushing valid evidence apart. Repeated passages can inflate retrieval scores if near duplicates cross the train/test boundary. Evaluate on unseen topics or documents and measure whether the retrieved text actually supports an answer.

A cross-encoder jointly reads query and passage and can model fine-grained interactions, but cannot precompute a standalone vector for each passage. A common architecture retrieves candidates with a dual encoder and reranks a small subset jointly. The retrieval threshold limits what the reranker can recover.
