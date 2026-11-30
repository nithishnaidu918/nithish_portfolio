---
title: "Neural networks from the first prediction"
description: "Follow one input through a neuron, a hidden layer, a loss and a weight update."
category: "deep-learning"
---

## One neuron, one prediction

Suppose a model predicts transcript editing time from recording length. Start with one input x = 2, a weight w = 0.5 and bias b = 1. The layer computes wx + b = 2. The weight sets how strongly length affects the estimate. The bias lets the model predict a nonzero duration even when the input is zero. Neither parameter is chosen separately for each recording. Training learns values shared across examples.

If the true editing time is 3, the squared error is (2 − 3)² = 1. The derivative of this loss with respect to the prediction is −2. Multiplying by x gives the weight gradient −4. The bias gradient is −2. With learning rate 0.1, gradient descent updates the weight to 0.9 and the bias to 1.2. The new prediction is 3.0. This single example happens to fit exactly. Only measurements on other recordings can tell whether the new parameters generalize.

## From a linear layer to an MLP

A dense layer learns one weighted sum per output unit. An input batch with shape [8, 4] holds eight records and four features per record. A layer mapping four features to six outputs has 24 weights and six biases. Its output shape is [8, 6]. A following layer mapping six values to two scores produces [8, 2].

Stacking linear layers alone still gives a linear transformation, since their matrices can be multiplied together. A nonlinear activation between layers changes what the network can express. ReLU returns zero for negative inputs and passes positive inputs through. Different hidden units can become active in different regions of the input space. A multilayer perceptron (MLP) combines those units to learn patterns that a single weighted sum cannot capture.

## Match the output to the target

For a continuous duration, the network can output one number and minimize mean squared or absolute error. For mutually exclusive classes, it outputs one unnormalized score, or logit, per class. Cross-entropy encourages the correct class to outrank its alternatives. For labels that can coexist, such as “contains a decision” and “contains a question,” each output can use a separate binary loss. Choosing the wrong setup changes the meaning of every prediction.

## What backpropagation stores

The forward pass records intermediate values. The chain rule carries the loss gradient backwards through those operations. The optimizer then uses gradients to change parameters. Backpropagation computes the direction of change; the optimizer determines the step. A batch averages evidence from several examples, an epoch passes through the training set once, and validation estimates how the learned rule behaves on held-out inputs.

## Checking the scalar update in code

```python
x, target = 2.0, 3.0
w, b = 0.5, 1.0
residual = w*x + b - target
dw, db = 2*residual*x, 2*residual
w, b = w - 0.1*dw, b - 0.1*db
assert abs(w*x + b - target) < 1e-12
```
