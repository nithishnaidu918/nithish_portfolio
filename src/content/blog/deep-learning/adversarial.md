---
title: "Adversarial generation and competing training objectives"
description: "Train a generator and discriminator on a distribution whose failure modes can be inspected."
category: "Deep learning"
---

## What each network learns

A generator transforms random noise into a candidate data point. A discriminator estimates which points look real. For logistic adversarial training, discriminator loss encourages high logits for real points and low logits for generated points. The common non-saturating generator objective instead pushes the discriminator logit of a generated point upward. That supplies a useful gradient when the discriminator initially rejects obvious fakes.

The two optimizers are solving a moving problem. A lower generator loss can mean a better generator or a temporarily weaker discriminator. If the target has two clusters, producing realistic samples in just one is mode collapse. Inspect coverage as well as realism. This numerical example uses scalar observations, so the training mechanics are separate from any vision framework.

## Which gradient reaches which parameters?

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(12)
def network():
    return nn.Sequential(nn.Linear(1, 24), nn.LeakyReLU(0.2), nn.Linear(24, 1))
G, D = network(), network()
og = torch.optim.Adam(G.parameters(), lr=0.001)
od = torch.optim.Adam(D.parameters(), lr=0.001)
for _ in range(120):
    real = 2 * (2 * torch.randint(2, (48, 1)) - 1) + 0.2 * torch.randn(48, 1)
    fake = G(torch.randn(48, 1))
    od.zero_grad()
    dloss = F.softplus(-D(real)).mean() + F.softplus(D(fake.detach())).mean()
    dloss.backward()
    od.step()

    D.requires_grad_(False)
    og.zero_grad()
    gloss = F.softplus(-D(G(torch.randn(48, 1)))).mean()
    gloss.backward()
    og.step()
    D.requires_grad_(True)
assert torch.isfinite(gloss) and torch.isfinite(dloss)
```

Detaching fake for the discriminator step removes the generator from that computation. Freezing discriminator parameters for the generator step still permits differentiation of the discriminator output with respect to its input. Wrapping that step in no_grad would break the learning signal.

A VAE adds an explicit latent prior and reconstruction likelihood; a diffusion model learns a sequence of denoising updates; adversarial training learns from a changing discriminator. Sampling a basic GAN takes one generator pass. Diffusion typically uses multiple reverse steps. The trade-off includes training stability, sample diversity, likelihood assumptions and inference cost. These objectives answer different questions and their raw losses cannot be compared numerically.
