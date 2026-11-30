---
title: "Tensors, broadcasting and reverse-mode differentiation"
description: "Derive the backward pass for a batch and verify it against autograd and finite differences."
category: "Deep learning"
---

## A batch is a matrix of examples

Let X have B rows and D columns. One row contains the features for a single example. The linear map Z = XW + b uses a D-by-H weight matrix and one bias per output. The same bias is added to every row by broadcasting. Shape compatibility does not guarantee semantic correctness. Subtracting a target of shape [B] from predictions of shape [B, 1] produces a [B, B] array. Every prediction is then compared to every target. Keeping both shapes [B, 1] avoids that accidental objective.

## Work backward from a scalar

Let G be the derivative of a scalar loss with respect to Z. Weight W[d,h] influences each row through X[i,d]. Summing those paths gives dW = XᵀG. Similarly dX = GWᵀ. The bias was shared, so db is the row sum of G. If the loss is the mean of squared residuals over N elements, G = 2(Z−Y)/N. The factor N already appears in G; dividing the weight gradient again would shrink the update.

## Three independent views of a derivative

This code checks the gradient of one parameter locally by perturbing it in both directions. Double precision helps distinguish an actual derivative error from rounding.

```python
import torch

x = torch.tensor([[1., 2.], [3., -1.]], dtype=torch.float64)
y = torch.tensor([[1.], [2.]], dtype=x.dtype)
w = torch.tensor([[0.4], [-0.2]], dtype=x.dtype, requires_grad=True)
def objective(weights):
    return ((x @ weights - y) ** 2).mean()

loss = objective(w)
grad, = torch.autograd.grad(loss, w)
manual = x.T @ (2 * (x @ w - y) / y.numel())
step = torch.zeros_like(w)
step[0, 0] = 1e-5
numeric = (objective(w + step) - objective(w - step)) / 2e-5
assert torch.allclose(grad, manual)
assert torch.allclose(numeric, grad[0, 0])
```

The forward predictions are 0 and 1.4. The two residuals are −1 and −0.6, and the first weight gradient is −2.8. A negative derivative means increasing that weight slightly lowers this loss. A finite difference checks a local slope. At a ReLU kink the derivative is not unique, so perform numerical checks away from the kink. Reverse mode computes gradients for all weights from one scalar loss in a backward traversal. That is why it suits models with millions of parameters and one training objective.
