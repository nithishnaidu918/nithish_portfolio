---
title: "LSTMs for text in PyTorch"
description: "Trace forget, input and output gates through a long short-term memory network."
category: "deep-learning"
---

## Two states with different jobs

In “The slides that Mira reviewed yesterday are ready,” a model encounters several words between the subject and its verb. A long short-term memory network maintains a cell state c and an exposed hidden state h. At each step, gates computed from the new token and previous hidden state regulate the information carried forward. A sigmoid gate produces values between zero and one for each coordinate.

The forget gate multiplies the previous cell. The input gate multiplies a proposed update. Adding these terms gives the new cell. The output gate multiplies the squashed cell to produce the visible hidden state. The additive cell path helps preserve information across many steps when the forget gate stays near one.

## A single coordinate by hand

Suppose a cell starts at 0.8. A forget gate of 0.9 retains 0.72. An input gate of 0.2 and candidate of −0.5 contribute −0.10. The cell becomes 0.62. With an output gate of 0.5, the exposed state is about 0.276, half of tanh(0.62). A small output can therefore coexist with a relatively strong stored signal. Gates are learned for each example and time step.

## Variable-length sentences

```python
import torch
from torch import nn
from torch.nn.utils.rnn import pack_padded_sequence

ids = torch.tensor([[2, 5, 3], [4, 6, 0]])
lengths = torch.tensor([3, 2])
embedding = nn.Embedding(10, 8, padding_idx=0)
packed = pack_padded_sequence(
    embedding(ids), lengths, batch_first=True, enforce_sorted=False
)
encoder = nn.LSTM(8, 12, batch_first=True)
_, (hidden, cell) = encoder(packed)
logits = nn.Linear(12, 2)(hidden[-1])
```

The second sentence ends before its padding token. Packing ensures its returned state reflects two real tokens. With one layer and one direction, hidden and cell both have shape [1, 2, 12]. The classifier reads hidden. A sequence decoder that continues processing more tokens needs both states.

## Direction and deployment

A bidirectional LSTM has separate recurrences reading forward and backward. This helps label words when a complete sentence is available. A live captioner cannot use words that have not yet arrived. A unidirectional encoder can instead carry its two states from one chunk to the next. Reset both between unrelated conversations so an earlier speaker's hidden context does not affect another meeting.
