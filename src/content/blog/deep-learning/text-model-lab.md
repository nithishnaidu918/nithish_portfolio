---
title: "Train, generate and reload a causal transformer in PyTorch"
description: "Build a character vocabulary, generate masked batches, train a language model and verify a checkpoint."
category: "Deep learning"
---

## The full path from a string to a prediction

The vocabulary maps characters to integer IDs. A training pair consists of a window and the same window shifted one position. The model adds learned position embeddings, applies causal attention and predicts a distribution at each position. Validation uses whole held-out lines. Randomly splitting overlapping windows would leak nearly identical text into both sets.

The corpus here is intentionally tiny and contains no unknown validation characters. Real deployments need a defined unknown-token or subword fallback. The code runs on CPU, downloads no data and keeps its demonstration checkpoint in memory.

```python
import io
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(11)
train = ["red fox runs.", "blue fox rests.", "red bird rests.", "blue bird runs."]
valid = ["red fox rests.", "blue bird rests."]
chars = sorted(set("".join(train)))
ids = {c:i for i,c in enumerate(chars)}
width = 5
def pairs(lines):
    rows = [[ids[c] for c in line[j:j+width+1]]
            for line in lines for j in range(len(line)-width)]
    data = torch.tensor(rows)
    return data[:, :-1], data[:, 1:]

class CharLM(nn.Module):
    def __init__(self):
        super().__init__()
        self.emb = nn.Embedding(len(chars), 16)
        self.pos = nn.Embedding(width, 16)
        self.block = nn.TransformerEncoderLayer(16, 2, 32, dropout=0.,
                                                batch_first=True)
        self.out = nn.Linear(16, len(chars))
    def forward(self, x):
        t = x.size(1)
        h = self.emb(x) + self.pos(torch.arange(t, device=x.device))
        mask = torch.ones(t,t, dtype=torch.bool, device=x.device).triu(1)
        return self.out(self.block(h, src_mask=mask))

model = CharLM()
opt = torch.optim.AdamW(model.parameters(), lr=0.008)
x, y = pairs(train)
for _ in range(70):
    scores = model(x)
    loss = F.cross_entropy(scores.flatten(0,1), y.flatten())
    opt.zero_grad()
    loss.backward()
    opt.step()
model.eval()
with torch.no_grad():
    vx, vy = pairs(valid)
    validation_loss = F.cross_entropy(model(vx).flatten(0,1), vy.flatten())
    sequence = [ids[c] for c in "red "]
    for _ in range(12):
        prefix = torch.tensor([sequence[-width:]])
        sequence.append(model(prefix)[0,-1].argmax().item())
    generated = "".join(chars[i] for i in sequence)
    checkpoint = io.BytesIO()
    torch.save({"weights": model.state_dict(), "chars": chars}, checkpoint)
    checkpoint.seek(0)
    restored = torch.load(checkpoint, weights_only=True)
    clone = CharLM().eval()
    clone.load_state_dict(restored["weights"])
    assert restored["chars"] == chars
    assert torch.allclose(model(vx), clone(vx))
```

Perplexity is exp(mean negative log likelihood) for the specified tokenization. Character and subword perplexities are not directly comparable because one prediction covers different amounts of text. Overlapping validation windows here weight central characters repeatedly; scoring each new character once gives a different corpus statistic. The generated continuation tests the inference path but cannot substitute for validation across diverse documents.

The equality assertion uses evaluation mode on both models. For independent deployment store architecture settings and tokenizer rules with the checkpoint. Restoring an identical matrix with a different vocabulary order silently changes every decoded prediction.
