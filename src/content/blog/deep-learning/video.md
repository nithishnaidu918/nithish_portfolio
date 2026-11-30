---
title: "Video recognition: when a sign is defined by motion"
description: "Train a fast.ai clip classifier that can distinguish opposite motions with identical frames."
category: "Deep learning"
---

## Why averaging frames can discard the label

Imagine the same hand moving left and then reverse the clip so it moves right. The two clips contain exactly the same set of frames. Any classifier that independently embeds each frame and averages those embeddings produces exactly the same pooled representation for both clips. More training data cannot recover a distinction removed by the architecture. A model needs a representation sensitive to order: temporal differences, a recurrent state, temporal attention or a three-dimensional convolution.

A 3D convolution slides across time, height and width. A filter of temporal width three can respond to a feature shifting between adjacent frames. Sampling rate now matters as much as spatial resolution. A fixed four-frame displacement can represent very different speeds depending on the time between observations.

## Train a motion-sensitive fast.ai learner

The small generated clips isolate this property. Each pair uses the same frames in opposite order. The split groups paired clips, and both directions appear in both splits. A person-independent sign dataset would also need signer-level separation.

```python
import torch
from torch import nn
from torch.utils.data import TensorDataset
from fastai.vision.all import DataLoaders, Learner, CrossEntropyLossFlat, accuracy

def clips(seed, pairs):
    gen = torch.Generator().manual_seed(seed)
    xs, ys = [], []
    for i in range(pairs):
        y, x = torch.randint(1,7,(2,),generator=gen).tolist()
        v = torch.zeros(1,6,16,16)  # channels, time, height, width
        for t in range(6):
            v[0,t,y:y+3,x+t:x+t+3] = 1
        xs.extend([v, v.flip(1)])
        ys.extend([0,1])
    return TensorDataset(torch.stack(xs), torch.tensor(ys))

dls = DataLoaders.from_dsets(clips(11,64), clips(23,16), bs=8, num_workers=0)
motion = nn.Sequential(nn.Conv3d(1,8,(3,3,3)), nn.ReLU(),
                       nn.Conv3d(8,16,(2,3,3)), nn.ReLU(),
                       nn.AdaptiveMaxPool3d(1), nn.Flatten(), nn.Linear(16,2))
learner = Learner(dls, motion, loss_func=CrossEntropyLossFlat(), metrics=accuracy)
learner.fit_one_cycle(3, 0.003)
```

Time reversal deliberately swaps the target here, so treating it as a label-preserving augmentation would corrupt supervision. The two fixed random seeds can still draw overlapping starting positions. Treat this example as a test of temporal representation rather than an estimate of performance on unseen people.

A clip classifier returns one category for a presegmented sequence. Continuous sign recognition must also estimate boundaries or align a stream of frames to a sequence of labels. The CTC chapter explains one such alignment objective. Translation to a spoken language adds another task because a sign sequence and its translation can have different structures.
