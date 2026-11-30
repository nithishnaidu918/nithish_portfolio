---
title: "Diagnosing a neural network before deployment"
description: "Use learning curves, gradients and per-group errors to explain model failures."
category: "deep-learning"
---

## Read training and validation together

Imagine training loss falls from 1.2 to 0.1 while validation loss falls to 0.6 and then climbs to 1.0. Later updates increasingly fit details that do not transfer. Select a checkpoint using validation data. Early stopping can prevent further drift. If both losses remain high, investigate target encoding, input scaling, model capacity and the learning rate. A network with shuffled labels may eventually memorize training samples, so low training loss alone provides weak evidence.

## What regularization changes

Dropout randomly suppresses activations during training. Weight decay discourages large parameter magnitudes. Image augmentation expands the range of label-preserving appearances. These mechanisms change different parts of learning. On handshape images, cropping fingertips can change the class. In text, deleting a negation can reverse meaning. Stronger augmentation is only beneficial when labels remain defensible.

Batch normalization uses batch statistics during training and typically uses accumulated statistics during evaluation. Layer normalization operates across features within each example. In PyTorch, model.eval() changes behavior of modules such as dropout. torch.inference_mode() separately disables gradient tracking. Using both yields inference behavior with reduced overhead.

## Diagnose a specific failure

Suppose a sign classifier performs well overall but frequently confuses two gestures for unseen signers. First inspect the resized validation images and their true labels. If the discriminating finger is cut off, preprocessing is the first defect. If the distinction is movement, one image lacks the necessary evidence. A short sequence with ordered frames can represent motion. Collecting more still frames with the same ambiguity may leave the problem intact.

For a text classifier that excels only on short messages, inspect truncation, padding and prompt distribution. A decisive phrase beyond the maximum sequence length never reaches the encoder. Comparing errors by length distinguishes that case from general underfitting.

## Reproduce the prediction

A usable checkpoint pairs parameters with architecture, preprocessing, label order and version identifiers. fast.ai export can package inference transforms and vocabulary with the learner. A PyTorch state dictionary stores parameter tensors; inference code must recreate the matching model and tokenization. Compare predictions on fixed inputs before and after export. A changed class-index mapping can produce polished but completely wrong labels even when the weights load successfully.

## Finding a hidden group failure

```python
import torch
truth = torch.tensor([0, 1, 0, 1, 0, 1])
pred = torch.tensor([0, 1, 0, 1, 1, 0])
group = torch.tensor([0, 0, 0, 0, 1, 1])
per_group = [(pred[group == g] == truth[group == g]).float().mean().item()
             for g in group.unique()]
assert per_group == [1.0, 0.0]
```
