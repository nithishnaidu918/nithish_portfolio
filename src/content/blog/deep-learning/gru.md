---
title: "GRUs and choosing a text encoder in PyTorch"
description: "Understand reset and update gates and compare RNN, GRU and LSTM parameter counts."
category: "deep-learning"
---

## A memory update with two gates

A gated recurrent unit carries one hidden state. Its reset gate controls how much previous-state information enters a candidate. Its update gate blends the previous state with that candidate. In PyTorch's convention an update value near one retains the previous hidden value. A value near zero favors the candidate.

For one coordinate, let the previous state be 0.8, the candidate −0.2 and the update gate 0.75. The next state is 0.75 × 0.8 + 0.25 × (−0.2) = 0.55. This weighted path allows information to survive multiple steps while still letting evidence from a new token change the interpretation.

## A text classifier with a real loss

```python
import torch
from torch import nn

class IntentEncoder(nn.Module):
    def __init__(self):
        super().__init__()
        self.embedding = nn.Embedding(20, 8)
        self.gru = nn.GRU(8, 12, batch_first=True)
        self.head = nn.Linear(12, 3)

    def forward(self, token_ids):
        _, hidden = self.gru(self.embedding(token_ids))
        return self.head(hidden[-1])

model = IntentEncoder()
inputs = torch.tensor([[1, 2, 3], [4, 2, 5]])
labels = torch.tensor([0, 2])
optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
optimizer.zero_grad()
loss = nn.CrossEntropyLoss()(model(inputs), labels)
loss.backward()
optimizer.step()
```

The inputs are equal-length sequences. Labels are integer class IDs. Each row of logits competes across three possible intents. One optimizer step demonstrates the mechanics; useful intent classification requires representative labeled data and a separate validation split.

## Compare capacity fairly

For input width I and hidden width H, each gate-sized affine transformation in a single PyTorch recurrent layer has H×I input weights, H×H recurrent weights and two H-sized bias vectors by default. With I=8 and H=12 this is 264 parameters. A plain RNN uses one such set, a GRU uses three (792 parameters), and a standard LSTM uses four (1,056). These counts exclude embeddings and classification heads.

A plain RNN offers a small baseline. A GRU adds selective retention with fewer parameters than an equal-width LSTM. An LSTM separates storage from exposure. Compare under the same tokenization, data split, stopping criterion and latency budget. A bidirectional encoder can use the full sentence for classification, while left-to-right generation requires causal information flow.
