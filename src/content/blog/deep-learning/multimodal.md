---
title: "Multimodal alignment and image–text retrieval with fast.ai and PyTorch"
description: "Connect a fast.ai image representation and a PyTorch text encoder in a shared embedding space."
category: "Deep learning"
---

## Which information is present in both modalities?

A photo of a hand and the caption “open palm” describe related content, but pixel coordinates and token IDs cannot be compared directly. Separate encoders map each input to a vector; learned projections then map their outputs into a shared space. Normalizing vectors makes their dot product a cosine similarity. A batch of paired examples supplies positive matches. Competing images and captions supply contrastive negatives.

A crucial complication appears even in the shapes lab. If a batch contains five circles with the identical caption “circle,” treating only diagonal pairs as positives makes four valid matches per circle into negatives. The following example uses one text prototype per class. Its cross-entropy learns to classify images by similarity to those prototypes. This is supervised alignment on two seen labels, not evidence of general zero-shot recognition.

## Reuse the fast.ai image backbone

Run after the shapes lab with learn and dls. The fast.ai ResNet learner has a body and a classification head. Here the body stays frozen while a projection and tiny PyTorch text encoder learn the common space.

```python
import torch
from torch import nn
from torch.nn import functional as F
from fastai.vision.all import vision_learner

body = learn.model[0].eval()
device = next(body.parameters()).device
images, labels = dls.one_batch()
with torch.no_grad():
    features = body(images.to(device)).mean((-2, -1))
project = nn.Linear(features.size(-1), 16).to(device)
text = nn.Embedding(len(dls.vocab), 16).to(device)
word_ids = torch.arange(len(dls.vocab), device=device)
opt = torch.optim.Adam(list(project.parameters()) + list(text.parameters()), lr=0.01)
for _ in range(10):
    image_vec = F.normalize(project(features), dim=-1)
    text_vec = F.normalize(text(word_ids), dim=-1)
    logits = image_vec @ text_vec.T / 0.1
    loss = F.cross_entropy(logits, labels.to(device))
    opt.zero_grad()
    loss.backward()
    opt.step()
assert logits.shape == (len(images), len(dls.vocab))
```

A real caption encoder reads token sequences rather than memorizing one embedding per class. Training data must span descriptions, objects and contexts for meaningful transfer. A model can exploit a background texture or caption prefix that happens to correlate with a label. Retrieval evaluation should hold out near duplicates and test both image-to-text and text-to-image ranking.

Late fusion can combine modality-specific scores, whereas a cross-attention model can condition individual token features on image regions. Dual encoders permit independent indexing. Cross-attention can express finer interactions, at higher cost per pair. For sign recognition, ordered frames may be necessary to distinguish motions with identical start and end handshapes.
