---
title: "Training an image denoiser with a fast.ai Learner"
description: "Use fast.ai to optimize a time-conditioned image diffusion objective on the generated shapes."
category: "Deep learning"
---

## Convert labeled images into noise-prediction pairs

The diffusion derivation used vectors. For images the noise has the same channel, height and width as the clean input. The network must predict one noise value for each pixel channel. A classifier's pooling head would destroy that spatial layout. A denoiser preserves the image dimensions. A U-Net can supply larger receptive fields and skip connections; the compact convolutional model below is intentionally small enough to inspect.

Use the shapes lab's dls. A fast.ai callback replaces the classification target after loading each batch. The time index is part of the model input. The original class label is unnecessary because this model is unconditional. The existing image loader's transforms determine the clean input scale, so samples must be interpreted on that same scale. Do not use the classifier's accuracy metric with this objective.

```python
import torch
from torch import nn
from fastai.vision.all import Callback, Learner, MSELossFlat

steps = 32
beta = torch.linspace(0.001, 0.22, steps)
abar = (1 - beta).cumprod(0)

class MakeNoisePair(Callback):
    def before_batch(self):
        x = self.xb[0]
        t = torch.randint(steps, (len(x),), device=x.device)
        a = abar.to(x.device)[t].view(-1, 1, 1, 1)
        noise = torch.randn_like(x)
        self.learn.xb = (a.sqrt() * x + (1 - a).sqrt() * noise, t)
        self.learn.yb = (noise,)

class ImageNoiseModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(nn.Conv2d(4, 32, 3, padding=1), nn.SiLU(),
                                 nn.Conv2d(32, 32, 3, padding=1), nn.SiLU(),
                                 nn.Conv2d(32, 3, 3, padding=1))
    def forward(self, x, t):
        level = (t.float() / (steps - 1)).view(-1, 1, 1, 1).expand_as(x[:, :1])
        return self.net(torch.cat([x, level], 1))

denoiser = Learner(dls, ImageNoiseModel(), loss_func=MSELossFlat(),
                   cbs=MakeNoisePair())
denoiser.fit_one_cycle(1, 1e-3)
```

The time channel is constant over an image yet varies across batch examples. More capable models embed the time index and inject it at several resolutions. Spatial convolutions then learn how patterns depend on noise level. The callback also draws noise during validation, so epoch-to-epoch validation loss fluctuates. For precise model comparison, keep a fixed validation noise realization and time index per image.

Use the reverse sampler from the diffusion chapter with [batch,3,height,width] samples and the same beta schedule. A finite loss after one illustrative epoch does not establish a good generator. Compare coverage of both shape types and whether samples have coherent silhouettes. Conditioning on class or text would require adding the condition during training as well as passing it during sampling.
