---
title: "Autoencoders and variational autoencoders"
description: "Derive a variational loss and train a tiny PyTorch latent model for token counts."
category: "Deep learning"
---

## Reconstruction and the bottleneck

An autoencoder compresses an observation into a code z and reconstructs it. If the code has enough capacity, the system can memorize the identity function. A bottleneck, corrupted input or a constraint on the latent representation encourages more useful features. A standard deterministic autoencoder does not specify which latent codes are plausible for generation.

A variational autoencoder defines a prior p(z), a decoder p(x|z) and an encoder q(z|x). Its negative evidence lower bound is the expected negative log likelihood of reconstruction plus KL(q||p). For a diagonal Gaussian encoder and standard normal prior, the KL term per coordinate equals (μ² + exp(log variance) − 1 − log variance)/2. The encoder can express uncertainty and pays a cost for drifting from the prior. [Kingma and Welling](https://arxiv.org/abs/1312.6114)

## Reparameterization in a document model

Here x is a four-token count vector. The decoder produces a vocabulary distribution, so reconstruction is the negative sum of observed counts times log token probabilities. Document length is conditioned on rather than generated. Sampling z = μ + σ ε moves randomness into ε and leaves a differentiable path to the encoder.

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(8)
counts = torch.tensor([[3., 2., 0., 0.], [0., 0., 2., 3.],
                       [4., 1., 0., 0.], [0., 1., 1., 3.]])
enc = nn.Sequential(nn.Linear(4, 12), nn.ReLU(), nn.Linear(12, 4))
dec = nn.Linear(2, 4)
opt = torch.optim.Adam(list(enc.parameters()) + list(dec.parameters()), lr=0.02)
for _ in range(50):
    mu, logvar = enc(counts / counts.sum(-1, keepdim=True)).chunk(2, -1)
    z = mu + (0.5 * logvar).exp() * torch.randn_like(mu)
    reconstruction = -(counts * F.log_softmax(dec(z), dim=-1)).sum(-1)
    kl = 0.5 * (mu.square() + logvar.exp() - 1 - logvar).sum(-1)
    loss = (reconstruction + kl).mean()
    opt.zero_grad()
    loss.backward()
    opt.step()
with torch.no_grad():
    words = dec(torch.randn(1, 2)).softmax(-1).multinomial(5, replacement=True)
assert words.shape == (1, 5)
```

Generating from the prior uses the decoder without an input document. The generated IDs have no learned syntax because the reconstruction objective discarded word order. A sequence decoder changes that assumption. If KL collapses toward zero and the decoder predicts well from other inputs, it may be ignoring z. Monitoring both terms is more informative than watching total loss alone. Increasing the KL coefficient encourages stronger regularization but also changes the original variational objective.
