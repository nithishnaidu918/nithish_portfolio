---
title: "Masked-language pretraining and encoder fine-tuning in PyTorch"
description: "Train a bidirectional masked encoder and transfer its representations to a sentence classifier."
category: "Deep learning"
---

## What the training target hides

A masked-language encoder uses both left and right context to recover selected tokens. Only selected positions contribute to the loss. If the original token is visible at every supervised position, a powerful encoder can learn to copy it. Conversely, padding must never become a prediction target. Real masking schemes may mask, replace or retain different fractions of selected real tokens. The simple example always replaces selected tokens with a dedicated mask ID.

Autoregressive pretraining has a different information boundary. Each position predicts the next token from its prefix. A bidirectional masked encoder is therefore useful for classifying a completed sentence, but its unrestricted self-attention is unsuitable as a causal generator.

## Pretrain, then attach a new decision head

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(15)
sentences = torch.tensor([[1,3,4,6],[1,3,5,6],[1,7,8,9],[1,7,5,9]])
word = nn.Embedding(11,16)
position = nn.Embedding(4,16)
encoder = nn.TransformerEncoderLayer(16,2,32,dropout=0.,batch_first=True)
lm = nn.Linear(16,11)
body = nn.ModuleList([word,position,encoder])
def hidden(ids):
    return encoder(word(ids) + position(torch.arange(ids.size(1))))

pretrain = torch.optim.Adam(list(body.parameters()) + list(lm.parameters()), lr=.005)
for step in range(40):
    col = 1 + step % 3
    corrupted = sentences.clone()
    corrupted[:,col] = 10
    targets = torch.full_like(sentences,-100)
    targets[:,col] = sentences[:,col]
    pretrain.zero_grad()
    loss = F.cross_entropy(lm(hidden(corrupted)).flatten(0,1), targets.flatten())
    loss.backward()
    pretrain.step()

head = nn.Linear(16,2)
labels = torch.tensor([0,0,1,1])
tune = torch.optim.Adam([{"params":body.parameters(),"lr":.001},
                         {"params":head.parameters(),"lr":.01}])
for _ in range(25):
    scores = head(hidden(sentences)[:,0])
    tune.zero_grad()
    F.cross_entropy(scores,labels).backward()
    tune.step()
assert scores.shape == (4,2)
```

Token 1 is the summary position. Its representation can attend to the entire sentence. The pretraining token head is no longer needed by the classifier. The new head receives a larger learning rate than the reused encoder. Freezing the body measures how immediately useful its features are; tuning the body lets representations adapt to the new labels.

Four sentences demonstrate parameter transfer, not the benefit of large-scale pretraining. To establish that benefit, compare against a randomly initialized encoder with the same downstream labels, tuning budget and evaluation split. Record tokenizer and vocabulary revisions; swapping token IDs changes which learned embeddings enter the encoder.
