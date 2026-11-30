---
title: "Self-supervised image learning with a fast.ai Learner"
description: "Train a projection from paired views and inspect how the contrastive denominator is constructed."
category: "Deep learning"
---

## What the positive pair teaches

Two augmented views of one source image form a positive pair. Other images in the minibatch form potential negatives. Learning makes the positive views agree despite changes in position or intensity. Those transformations define which distinctions the representation can discard. A horizontal flip may preserve the class of a square but change a directional gesture. Augmentation is a modeling assumption.

Use dls from the generated shapes lab. The callback creates two views without using class labels. The positive for row i in the first half of the combined batch is at row i+B. Each row must exclude its own similarity from the denominator. Otherwise matching a vector with itself would dominate the competition.

```python
import torch
from torch import nn
from torch.nn import functional as F
from fastai.vision.all import Callback, Learner

class TwoViews(Callback):
    def before_batch(self):
        x = self.xb[0]
        def jitter(batch):
            scale = 0.8 + 0.4 * torch.rand(len(batch),1,1,1, device=batch.device)
            return batch * scale + 0.03 * torch.randn_like(batch)
        self.learn.xb = (torch.cat([jitter(x), jitter(x)], dim=0),)
        self.learn.yb = (torch.arange(len(x), device=x.device),)

def contrastive(z, original_ids):
    b = len(original_ids)
    z = F.normalize(z, dim=-1)
    scores = z @ z.T / 0.2
    diagonal = torch.eye(2*b, dtype=torch.bool, device=z.device)
    scores = scores.masked_fill(diagonal, float("-inf"))
    positives = (torch.arange(2*b, device=z.device) + b) % (2*b)
    return F.cross_entropy(scores, positives)

encoder = nn.Sequential(nn.Conv2d(3,16,3,padding=1), nn.ReLU(),
                        nn.AdaptiveAvgPool2d((3,3)), nn.Flatten(),
                        nn.Linear(144,32))
ssl = Learner(dls, encoder, loss_func=contrastive, cbs=TwoViews())
ssl.fit_one_cycle(1, 1e-3)
```

In a batch of eight originals there are sixteen views. Every row has one designated positive and fourteen other-image negatives. If two distinct originals have the same semantic class, instance discrimination still treats them as negatives. The loss may learn instance-specific cues, especially on a tiny dataset. Validation loss on random views also has sampling noise.

To evaluate representation transfer, freeze the encoder, train a small classifier on labeled training features and score it on unseen examples. This linear-probe setup isolates how much class information is already present. Full fine-tuning measures adaptability instead. Masked image modeling supplies a different pretext task: reconstruct selected patches from the surrounding visible patches. A reconstruction target emphasizes recoverable details; contrastive augmentation emphasizes invariance.
