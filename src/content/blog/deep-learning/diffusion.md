---
title: "Diffusion models from forward noise to reverse sampling"
description: "Implement noise prediction and an ancestral sampler on a small continuous distribution."
category: "Deep learning"
---

## Define the forward process

At step t choose a small noise variance βₜ, set αₜ = 1 − βₜ and let āₜ be the product of α up through t. A clean point x₀ can be corrupted directly to any noise level: xₜ = √āₜ x₀ + √(1−āₜ) ε, where ε is standard Gaussian. The network receives xₜ and the time index and learns to estimate ε. Without the index, it would have to infer how severely the observation was corrupted.

The same principle underlies image diffusion, but the following CPU experiment models a continuous two-cluster distribution rather than images. It includes both training and sampling, making the noise schedule and reverse update visible. A learned image denoiser needs considerably more data and compute. [Ho, Jain and Abbeel](https://arxiv.org/abs/2006.11239)

## A full denoising loop

```python
import torch
from torch import nn

torch.manual_seed(3)
T = 64
beta = torch.linspace(0.001, 0.15, T)
alpha = 1 - beta
abar = alpha.cumprod(0)
net = nn.Sequential(nn.Linear(3, 64), nn.SiLU(), nn.Linear(64, 64),
                    nn.SiLU(), nn.Linear(64, 2))
opt = torch.optim.Adam(net.parameters(), lr=0.003)
def predict(x, t):
    return net(torch.cat((x, t[:, None].float() / (T - 1)), dim=1))

for _ in range(400):
    x0 = (torch.randint(2, (64, 1)) * 2 - 1) * 1.5 + 0.2 * torch.randn(64, 2)
    t = torch.randint(T, (64,))
    eps = torch.randn_like(x0)
    a = abar[t, None]
    xt = a.sqrt() * x0 + (1 - a).sqrt() * eps
    loss = (predict(xt, t) - eps).square().mean()
    opt.zero_grad()
    loss.backward()
    opt.step()

with torch.no_grad():
    x = torch.randn(128, 2)
    for k in reversed(range(T)):
        t = torch.full((len(x),), k)
        mean = (x - beta[k] * predict(x, t) / (1 - abar[k]).sqrt()) / alpha[k].sqrt()
        if k:
            variance = beta[k] * (1 - abar[k-1]) / (1 - abar[k])
            x = mean + variance.sqrt() * torch.randn_like(x)
        else:
            x = mean
assert torch.isfinite(x).all()
```

Time indices here start at zero, so the first table entry already represents a noisy step. The final reverse step adds no additional noise. The finite-value check detects numerical failure, not sample quality. To evaluate the toy model, compare the fraction of generated points near each true center and the within-cluster spread; a mean near zero can hide samples concentrated in the empty gap. In latent diffusion, an autoencoder maps observations into a lower-dimensional space, diffusion operates there, and a decoder reconstructs observations. An imperfect decoder bounds the final detail even with a strong denoiser.
