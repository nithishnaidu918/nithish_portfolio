---
title: "Reading a result: baselines, ablations and uncertainty"
description: "Compute a paired bootstrap interval and separate an architectural claim from an experimental result."
category: "Deep learning"
---

## What is the unit of evidence?

Suppose two text classifiers process the same held-out meetings. Comparing their headline accuracies ignores that some meetings are intrinsically harder for both models. Record the correctness difference on each meeting. A paired comparison preserves the shared inputs. If multiple utterances belong to the same speaker or meeting, resample the independent groups rather than treating thousands of correlated utterances as independent replications.

A paper's ablation removes or changes one component while preserving the training and evaluation design. If a larger architecture also receives more data and training steps, the comparison measures a system-level change. It cannot isolate the causal contribution of that architecture. A useful methods section identifies data revisions, preprocessing, tuning budget, checkpoint selection, seeds and the rules for excluding examples.

```python
import numpy as np

# Rows are independent meetings, values are each model's meeting-level accuracy.
old = np.array([.71,.60,.82,.55,.90,.72,.66,.81,.74,.62])
new = np.array([.75,.61,.80,.63,.90,.70,.72,.84,.78,.63])
delta = new - old
rng = np.random.default_rng(24)
idx = rng.integers(0, len(delta), size=(5000,len(delta)))
replicates = delta[idx].mean(axis=1)
low, high = np.quantile(replicates,[.025,.975])
assert low <= delta.mean() <= high
```

The observed effect is an absolute difference in average meeting accuracy. Multiplying by 100 converts it to percentage points. This interval describes variation under resampling these meetings, assuming they represent the population of interest. It does not account for retraining randomness, label errors or a future shift in language mix. Repeating training with several seeds addresses another source of variation.

## From a paper to an engineering decision

For a residual network, examine whether the comparison held depth and training conditions fixed while changing the shortcut. For an attention model, ask which sequence lengths drove the latency measurement. For a generator, inspect diversity alongside representative outputs. A paper demonstrates behavior under stated conditions. Deploying a result requires evidence at the intended input distribution, batch size, quality target and compute budget. An honest report states what was measured, the uncertainty around it, and which conclusions remain outside the experiment.
