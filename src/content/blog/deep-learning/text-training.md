---
title: "How PyTorch trains a sequence model"
description: "Understand token batches, embeddings, masking, gradients and inference."
category: "deep-learning"
---

## From text to a training pair

A tokenizer maps text to discrete IDs. An embedding table maps each ID to a trainable vector. Adjacent numerical IDs need not mean similar things. Suppose a sequence contains [7, 3, 9, 2]. Its input is [7, 3, 9] and its target is [3, 9, 2]. The model learns to predict one position ahead.

A recurrent network carries a hidden state across positions. In a transformer, attention lets a position combine information from several earlier positions directly. Position information distinguishes “Mira called Ravi” from the reversed order. A causal mask ensures that the representation at the first position cannot see the target at the second.

## One update in PyTorch

```python
import torch
from torch import nn
import torch.nn.functional as F

class TokenModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.words = nn.Embedding(10, 8, padding_idx=0)
        self.rnn = nn.GRU(8, 12, batch_first=True)
        self.head = nn.Linear(12, 10)

    def forward(self, ids):
        states, _ = self.rnn(self.words(ids))
        return self.head(states)

model = TokenModel()
optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
pad_id = 0
batch = torch.tensor([[2, 4, 5, 7], [2, 3, 7, 0]])

inputs = batch[:, :-1]
targets = batch[:, 1:]
optimizer.zero_grad()
logits = model(inputs)  # causal model returning [batch, time, vocabulary]
loss = F.cross_entropy(
    logits.reshape(-1, logits.size(-1)),
    targets.reshape(-1),
    ignore_index=pad_id,
)
loss.backward()
optimizer.step()
```

Flattening merges batch and time so every target aligns with one row of vocabulary scores. Cross-entropy takes raw logits. Applying softmax first would feed the loss different quantities than it expects. Ignoring padding removes artificial targets from the loss. An attention padding mask may also be needed depending on the model and padding layout.

Gradients accumulate in PyTorch, which explains the reset before this update. Intentional accumulation over microbatches approximates a larger batch when losses are weighted appropriately. Gradient clipping limits extreme updates during unstable training.

## Evaluation and generation

Evaluation mode changes layers such as dropout. Disabling gradient tracking during evaluation saves memory. Average validation loss by the number of real target tokens when batches have unequal padding. A model can improve on common punctuation while still missing names. Inspecting decoded predictions reveals such errors.

Generation repeatedly takes the final position's scores, chooses a token and appends it. Greedy decoding chooses the highest score. Sampling allows alternative continuations. A stop token or length limit ends generation. The entire pipeline depends on retaining the tokenizer and special token IDs alongside the weights.
