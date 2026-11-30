---
title: "Recurrent neural networks for text in PyTorch"
description: "Follow token embeddings and hidden states through a complete sequence classifier."
category: "deep-learning"
---

## Why word order changes the answer

“Ravi called Mira” and “Mira called Ravi” have the same word counts. Averaging embeddings loses the order that distinguishes the caller. A recurrent neural network reads one token at a time. At position t it combines the current embedding with the previous hidden state, adds a bias and applies a nonlinearity. The same parameters are reused at every position. After reading the last word, its state can encode information about earlier words.

## A complete forward pass

```python
import torch
from torch import nn

ids = torch.tensor([[2, 3, 4], [4, 3, 2]])
embedding = nn.Embedding(num_embeddings=8, embedding_dim=5)
encoder = nn.RNN(input_size=5, hidden_size=7, batch_first=True)
classifier = nn.Linear(7, 2)

vectors = embedding(ids)
states, final = encoder(vectors)
logits = classifier(final[-1])
assert states.shape == (2, 3, 7)
assert logits.shape == (2, 2)
```

Each row is an equal-length sentence. The embedding lookup produces [2, 3, 5]. The encoder returns one seven-value state for each token. The separate final tensor starts with a layer-and-direction axis. With one unidirectional layer, final[-1] selects the final state for both sentences. The classifier maps it to two scores per sentence. Randomly initialized weights produce arbitrary scores until training supplies labeled examples.

## Sequence labels versus token labels

For sentiment classification, each sentence has one target, so the classifier uses one state per sentence. For named-entity recognition, a label belongs to every token. Applying a linear layer to all states produces [batch, time, labels]. The loss should ignore padded target positions. Setting an embedding's padding index prevents that embedding row from being updated; it does not stop a recurrent layer from updating its state on padded time steps. Packed sequences or selection of each true last position addresses that difference.

## Backpropagation through time

A decision at the final position depends on earlier states. Its gradient reaches early tokens through repeated transformations. Repeated small derivatives can make distant evidence hard to learn, while large derivatives can cause unstable updates. Gradient clipping limits the norm of an update's gradient. Gated networks change how information moves through time. This motivates LSTMs and GRUs for text whose decisive word occurs early.
