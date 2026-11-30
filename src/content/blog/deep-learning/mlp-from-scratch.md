---
title: "Backpropagation from scratch in a two-layer neural network"
description: "Train an XOR classifier using manual matrix derivatives and compare with a linear decision boundary."
category: "Deep learning"
---

## A problem a single line cannot solve

XOR labels (0,0) and (1,1) as zero and the other two corners as one. A single straight decision boundary cannot separate those groups. A hidden layer can project the corners into a space where a linear output separates them. For a batch X compute H = tanh(XW₁+b₁), then scores S = HW₂+b₂. The output layer produces two logits per example.

## Derive every update

Cross-entropy averaged over B rows gives an output derivative G = (softmax(S) − Y)/B where Y is one-hot. The second weight gradient is HᵀG. Before propagating farther, multiply G by W₂ᵀ to recover the gradient with respect to H. The derivative of tanh at a unit whose output is h equals 1−h². Multiply pointwise to obtain the preactivation gradient D. The first weight gradient is XᵀD. Summing D and G over the batch gives the two bias gradients.

The code uses NumPy so no automatic differentiation hides the operations. All derivatives are computed before either weight matrix changes.

```python
import numpy as np

rng = np.random.default_rng(42)
x = np.array([[0,0], [0,1], [1,0], [1,1]], dtype=float)
labels = np.array([0,1,1,0])
y = np.eye(2)[labels]
w1, b1 = rng.normal(0, 0.6, (2, 8)), np.zeros(8)
w2, b2 = rng.normal(0, 0.6, (8, 2)), np.zeros(2)
for _ in range(1500):
    h = np.tanh(x @ w1 + b1)
    scores = h @ w2 + b2
    exps = np.exp(scores - scores.max(axis=1, keepdims=True))
    p = exps / exps.sum(axis=1, keepdims=True)
    g = (p - y) / len(x)
    d = (g @ w2.T) * (1 - h**2)
    dw1, dw2 = x.T @ d, h.T @ g
    w1 -= 0.15 * dw1
    b1 -= 0.15 * d.sum(axis=0)
    w2 -= 0.15 * dw2
    b2 -= 0.15 * g.sum(axis=0)
pred = (np.tanh(x @ w1 + b1) @ w2 + b2).argmax(axis=1)
assert np.array_equal(pred, labels)
```

Replacing tanh with an identity makes the two layers algebraically equivalent to one linear layer. Adding parameter count alone does not remove that limitation. Excessively large initial weights saturate tanh near ±1 and shrink its derivative. Zero initialization gives hidden units identical gradients and prevents specialization. This four-row dataset exposes one representational property; it contains no independent validation distribution from which to estimate real-world accuracy.
