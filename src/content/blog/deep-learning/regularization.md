---
title: "Normalization, regularization and generalization"
description: "Follow normalization axes and distinguish model fitting from validation decisions."
category: "Deep learning"
---

## Which observations share a statistic?

For text representations shaped [batch, time, width], layer normalization over width computes a separate mean and variance for every token. A second example in the batch cannot change the first example's normalized vector. Batch normalization instead combines observations for each feature or channel and ordinarily uses accumulated training statistics during evaluation. This distinction matters for small batches, distribution changes and sequence padding.

Dropout multiplies a training activation by a random binary mask and rescales retained values by 1/(1−p). Its expectation matches the unmasked activation, although predictions through a nonlinear network need not match exactly. Evaluation mode turns ordinary dropout off. Disabling gradient tracking alone does not change dropout behavior.

```python
import torch
from torch import nn

torch.manual_seed(4)
x = torch.randn(2, 3, 8)
layer = nn.LayerNorm(8, elementwise_affine=False)
normalized = layer(x)
assert torch.allclose(normalized.mean(-1), torch.zeros(2, 3), atol=1e-6)
other = x.clone()
other[1] += 50
assert torch.allclose(layer(other)[0], normalized[0])
drop = nn.Dropout(0.5)
drop.eval()
assert torch.equal(drop(x), x)
```

## Interpret the gap between curves

Training loss may exceed validation loss when training uses dropout or stronger data augmentation. Measure training examples again in evaluation mode before concluding that the split is suspicious. Conversely, nearly identical validation clips can hide overfitting if clips from the same signer appear on both sides. A group-aware split tests generalization to new signers.

Weight decay discourages large parameter values. Early stopping chooses the checkpoint using validation behavior. Repeatedly choosing architecture and stopping time on one validation set gradually adapts the experiment to that set. Reserve an untouched final test set. Report the prediction unit: averaging frame accuracy and averaging accuracy per signer can produce different conclusions because prolific signers contribute more frames.
