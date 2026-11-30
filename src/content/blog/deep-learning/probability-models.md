---
title: "Autoregressive likelihoods, normalizing flows and energy models"
description: "Derive an invertible density and compare likelihood computation across generative families."
category: "Deep learning"
---

## Three ways to assign probability

An autoregressive language model factors a sequence into conditional probabilities. It can score observed tokens in parallel with a causal mask during training, but sampling requires each preceding choice. A normalizing flow starts with a known density and maps its samples through an invertible transformation. It must account for how the map stretches volume. An energy model instead assigns an unnormalized score exp(−E(x)); converting it to a probability requires a normalizing constant that can be difficult to compute.

## Change of variables

Let z follow a standard normal and x = exp(s)z + m. To score x, recover z = (x−m)exp(−s). Its log density equals log p(z) − s. Widening a density distributes mass over a larger interval. Omitting the −s term would let the model improve its objective artificially by stretching the distribution. For independent coordinates sum their log-scale corrections. This one-dimensional flow has a known maximum-likelihood solution, useful for checking training.

```python
import torch
import math

torch.manual_seed(1)
data = torch.tensor([-1., 1., 3., 5.])
location = torch.nn.Parameter(torch.tensor(0.))
log_scale = torch.nn.Parameter(torch.tensor(0.))
opt = torch.optim.Adam([location, log_scale], lr=0.06)
for _ in range(250):
    z = (data - location) * (-log_scale).exp()
    logp = -0.5 * (z.square() + math.log(2 * math.pi)) - log_scale
    opt.zero_grad()
    (-logp.mean()).backward()
    opt.step()
assert abs(location.item() - data.mean().item()) < 0.02
assert abs(log_scale.exp().item() - data.std(unbiased=False).item()) < 0.02
```

A sequence of invertible maps adds their log-determinants. Coupling layers leave part of the coordinates unchanged and transform the rest conditioned on the unchanged part. That structure makes inversion and determinant calculation tractable while increasing expressiveness. A simple affine flow stays Gaussian and cannot learn multiple modes, however long it is trained.

A discrete energy model over three candidate labels can compute its normalization with logsumexp. For high-dimensional inputs the sum or integral can become impractical; approximate sampling or alternative training objectives change the computational problem. A GAN typically offers convenient sampling without an explicit normalized likelihood. A VAE optimizes a lower bound. A low reconstruction error, a high likelihood and visually convincing samples measure different properties.
