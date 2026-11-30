---
title: "Likelihood, softmax and numerically stable losses"
description: "Derive cross-entropy and distinguish single-label, multi-label and regression objectives."
category: "Deep learning"
---

## Why minimizing cross-entropy changes class scores

For an example with scores z and correct class k, softmax gives probability exp(z[k])/sum(exp(z)). Negative log likelihood therefore equals logsumexp(z) − z[k]. Differentiating with respect to score j gives p[j] − 1[j=k]. For probabilities [0.7, 0.2, 0.1] and true class 1, the score gradients are [0.7, −0.8, 0.1]. Gradient descent increases the true-class score and lowers the competing ones. The largest wrong probability receives the strongest downward correction.

## Stability is part of the algorithm

Adding the same constant to all logits leaves softmax unchanged. Subtract their maximum before exponentiating to prevent overflow. Feeding probabilities into an API that expects logits applies a second normalization and changes both the loss and gradient.

```python
import torch
from torch.nn import functional as F

z = torch.tensor([[1001., 1000., 999.]], requires_grad=True)
target = torch.tensor([1])
loss = F.cross_entropy(z, target)
grad, = torch.autograd.grad(loss, z)
expected = z.detach().softmax(-1) - F.one_hot(target, 3)
assert torch.allclose(grad, expected)
assert torch.allclose(loss, F.cross_entropy(z - 1000, target))
```

## Choose a probability model

A document can contain both a question and a commitment. Two independent sigmoid logits can represent both as likely. A softmax over those two labels forces them to compete. Binary cross-entropy with logits combines the sigmoid and logarithms stably. A per-label mask can exclude genuinely unknown labels; coding an unknown label as zero instead teaches absence.

For a numeric target, constant-variance Gaussian noise leads to squared error up to scale and a constant. Absolute error is less dominated by rare large residuals. Huber loss is quadratic near zero and linear farther away. The transition is measured in target units, so rescaling minutes to seconds changes a suitable threshold. When comparing training runs, record the reduction, number of valid targets and any class weights. The same reported loss can otherwise represent different tasks.
