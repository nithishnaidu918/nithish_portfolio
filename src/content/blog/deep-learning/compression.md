---
title: "Distillation, pruning and quantization"
description: "Implement teacher–student training and account for the memory a compressed model actually uses."
category: "Deep learning"
---

## What a student can learn from soft labels

For a three-way intent task, a teacher might assign [0.68,0.31,0.01]. A hard label keeps only the first class. Distillation can preserve the teacher's belief that the second class is a plausible alternative. Temperature T softens logits before the teacher and student distributions are compared. A conventional objective combines hard-label cross-entropy with T² times KL(teacher || student). The T² factor compensates for gradient rescaling as temperature changes.

## A compact text model learns from a larger one

```python
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(6)
ids = torch.tensor([[1,2], [2,1], [3,4], [4,3], [5,6], [6,5]])
y = torch.tensor([0,0,1,1,2,2])
class Intent(nn.Module):
    def __init__(self, width):
        super().__init__()
        self.words = nn.Embedding(7, width)
        self.head = nn.Linear(width, 3)
    def forward(self, tokens):
        return self.head(self.words(tokens).mean(1))

teacher, student = Intent(24), Intent(4)
opt = torch.optim.Adam(teacher.parameters(), lr=0.05)
for _ in range(30):
    opt.zero_grad()
    F.cross_entropy(teacher(ids), y).backward()
    opt.step()
T = 2.0
with torch.no_grad():
    soft = (teacher.eval()(ids) / T).softmax(-1)
opt = torch.optim.Adam(student.parameters(), lr=0.04)
for _ in range(40):
    z = student(ids)
    imitation = F.kl_div((z / T).log_softmax(-1), soft, reduction="batchmean")
    loss = 0.5 * F.cross_entropy(z, y) + 0.5 * T**2 * imitation
    opt.zero_grad()
    loss.backward()
    opt.step()
assert sum(p.numel() for p in student.parameters()) < sum(p.numel() for p in teacher.parameters())
```

KL divergence is directional. The API takes student log probabilities and teacher probabilities in that order for this objective. A teacher can transmit systematic errors, so compare on held-out human labels and underrepresented classes.

Pruning removes selected connections or whole channels. Setting arbitrary weights to zero does not shrink a dense tensor or guarantee faster kernels. Structured pruning changes matrix dimensions and is easier for standard hardware to exploit. Quantization maps a floating value to a finite integer grid using a scale and optional zero-point. Outliers can stretch the grid and reduce resolution for common values. Calibration data should represent real inference inputs. Measure model bytes, peak runtime memory, task quality and latency separately. A smaller file can still execute slowly if the runtime must dequantize every layer.
