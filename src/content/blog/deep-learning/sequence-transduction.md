---
title: "Sequence-to-sequence models, teacher forcing and decoding"
description: "Train a PyTorch encoder–decoder on text tokens and distinguish training inputs from generation inputs."
category: "Deep learning"
---

## Why an encoder and a decoder?

A sequence classifier produces one label. Translation, caption generation and rewriting produce an ordered output whose length can differ from the input. An encoder maps source tokens to states. A decoder predicts target tokens one at a time conditioned on source information and earlier output tokens. In a basic recurrent system the final encoder state initializes the decoder. Compressing a long source into one vector creates a bottleneck. Cross-attention allows each decoding step to read a different weighted mixture of source states.

## Shift the target, then check what the decoder saw

In the toy transformation “red blue” → “blue red,” let 1 be the start token, 2 the end token, and 3 and 4 the words. To predict [4,3,2], feed the decoder [1,4,3]. Feeding [4,3,2] as both input and target would allow copying the target at the same position. Here two source examples are equal length, so padding masks are unnecessary.

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(9)
src = torch.tensor([[3, 4], [4, 3]])
target = torch.tensor([[4, 3, 2], [3, 4, 2]])
embed = nn.Embedding(5, 8)
encoder, decoder = nn.GRU(8, 16, batch_first=True), nn.GRU(8, 16, batch_first=True)
out = nn.Linear(16, 5)
parts = nn.ModuleList([embed, encoder, decoder, out])
opt = torch.optim.Adam(parts.parameters(), lr=0.03)
start = torch.ones((2, 1), dtype=torch.long)
for _ in range(80):
    _, memory = encoder(embed(src))
    previous = torch.cat([start, target[:, :-1]], dim=1)
    states, _ = decoder(embed(previous), memory)
    loss = F.cross_entropy(out(states).flatten(0, 1), target.flatten())
    opt.zero_grad()
    loss.backward()
    opt.step()

with torch.no_grad():
    _, state = encoder(embed(src[:1]))
    token = start[:1]
    result = []
    for _ in range(6):
        step, state = decoder(embed(token), state)
        token = out(step).argmax(-1)
        result.append(token.item())
        if result[-1] == 2:
            break
assert result == [4, 3, 2]
```

During training the previous target token comes from the correct sequence. During inference it comes from the model's last choice. An early mistake can therefore change all later inputs. Greedy decoding commits to the best current token. Beam search keeps several prefixes ranked by cumulative log probability, sometimes adjusted for length. Sampling draws from a distribution and increases variation. For translation, evaluate a generated sequence as well as teacher-forced token loss. This toy network memorizes two examples; it does not establish a general rule for reversing arbitrary sentences.
