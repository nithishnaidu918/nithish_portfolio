---
title: "Graph neural networks and message passing"
description: "Implement a graph convolution and distinguish node information from neighborhood information."
category: "Deep learning"
---

## When a table of independent examples loses the signal

A document might be hard to classify from its text alone but easier when its citations are known. A graph represents documents as nodes and citations as edges. Each node begins with a feature vector. One message-passing layer combines neighboring vectors before applying a learned transformation. Two layers can transmit information along paths of length two. Using the same transformation at every node makes the operation compatible with renumbering nodes.

A graph convolution can add self-loops to adjacency A, compute the resulting degree matrix D and aggregate with S = D⁻¹ᐟ²(A+I)D⁻¹ᐟ². The normalization limits the scale of high-degree nodes. For an isolated node the self-loop preserves its own features. Dense adjacency is readable for four documents; real sparse graphs need sparse operations or sampled neighborhoods.

## A trainable classifier on linked documents

```python
import torch
from torch import nn

A = torch.tensor([[0,1,0,0],[1,0,1,0],[0,1,0,1],[0,0,1,0]], dtype=torch.float)
X = torch.tensor([[1.,0.],[0.8,0.2],[0.2,0.8],[0.,1.]])
y = torch.tensor([0,0,1,1])
edges = A + torch.eye(len(A))
degree = edges.sum(1).rsqrt()
S = degree[:,None] * edges * degree[None,:]
net = nn.Sequential(nn.Linear(2, 8), nn.ReLU(), nn.Linear(8, 2))
opt = torch.optim.Adam(net.parameters(), lr=0.03)
for _ in range(40):
    scores = net(S @ X)
    loss = nn.functional.cross_entropy(scores[[0,3]], y[[0,3]])
    opt.zero_grad()
    loss.backward()
    opt.step()
permutation = torch.tensor([2,0,3,1])
assert torch.allclose(net(S[permutation][:,permutation] @ X[permutation]),
                      net(S @ X)[permutation], atol=1e-6)
```

The supervised loss uses only two node labels. The aggregation still sees the whole graph and all node features. That is a transductive setup. If the deployment goal is to classify newly arriving documents, evaluate on nodes or graphs first seen after training. Future citation links can leak information across a chronological split.

Repeated averaging may make previously distinct representations similar, a phenomenon called oversmoothing. Wider neighborhoods also increase computational cost and can compress many unrelated signals into one vector. Graph attention learns relative neighbor weights. Graph-level prediction additionally needs a permutation-invariant pooling operation, such as summing or averaging node states.
