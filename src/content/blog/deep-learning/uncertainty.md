---
title: "Calibration, uncertainty, robustness and interpreting predictions"
description: "Calculate calibration and attribution on held-out predictions and understand their limits."
category: "Deep learning"
---

## Confidence and correctness measure different properties

A classifier that is correct on 70 of 100 predictions assigned confidence 0.9 is overconfident in that region. Accuracy can stay fixed while confidence changes dramatically. Temperature scaling divides logits by a positive scalar fitted on a separate calibration split. This preserves class ordering while changing probabilities. A temperature learned on one domain can become inappropriate on another.

Expected calibration error bins confidence and weights the gap between empirical accuracy and average confidence. It depends on bin boundaries and sample size. Also inspect per-class behavior and a proper scoring rule such as negative log likelihood. An average over many easy examples can hide overconfidence on a rare intent.

## Compute a calibration summary

```python
import torch

p = torch.tensor([[.90,.10],[.15,.85],[.20,.80],[.55,.45]])
y = torch.tensor([0,1,0,1])
conf, pred = p.max(1)
correct = pred.eq(y).float()
ece = 0.0
for lo, hi in [(0.,.75),(.75,1.01)]:
    selected = (conf >= lo) & (conf < hi)
    if selected.any():
        ece += selected.float().mean() * (
            correct[selected].mean() - conf[selected].mean()
        ).abs()
nll = -p[torch.arange(len(y)), y].log().mean()
assert 0 <= ece <= 1 and nll > 0
```

The small bin has one prediction with confidence 0.55 and no correct outcome. The upper bin has two correct outcomes among three. Such small counts give unstable estimates, which is why a calibration plot should show bin sizes as well as gaps.

## What influenced one prediction?

For text, replacing a word with a mask can measure sensitivity to that intervention. The replacement may create an unnatural sentence. A gradient with respect to a continuous embedding measures a local change and can be tiny when activations saturate. Integrated gradients accumulates gradients along a path from a chosen baseline to the input; the baseline changes the interpretation. Attention weights alone are not a general causal explanation.

Evaluate robustness using plausible natural shifts, such as new microphones, unseen signers or longer transcripts. Report error by group and uncertainty on metrics. An abstention threshold exchanges coverage for lower risk among accepted predictions. Set it using validation examples and verify that enough cases remain covered for the system to be useful.
