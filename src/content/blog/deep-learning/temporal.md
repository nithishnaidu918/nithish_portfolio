---
title: "Time series, temporal convolutions and causal forecasting"
description: "Build windows with an explicit horizon and evaluate a trained model against persistence."
category: "Deep learning"
---

## A forecast has a time of origin

At time t a forecaster observes values through t and predicts a value at t+h. Centered smoothing can leak future information even when chronological train and test row numbers look correct. Build features using information available at the forecast origin. Fit scaling statistics on training history. Use the timestamps of the targets to assign examples to splits. A validation window may contain genuinely observed training history if deployment will have that same history.

A persistence baseline predicts the last observed value. For seasonal data another baseline repeats the value from one period earlier. A neural network has to improve on these simple rules at the actual horizon. A low error on a slowly changing series can otherwise be misleading.

## A temporal convolution with a direct forecast head

```python
import torch
from torch import nn

torch.manual_seed(2)
t = torch.arange(160, dtype=torch.float32)
series = torch.sin(t * 0.22) + 0.2 * torch.cos(t * 0.07)
width, horizon = 12, 3
windows = series.unfold(0, width + horizon, 1)
x, y = windows[:, :width].unsqueeze(1), windows[:, -1]
target_time = torch.arange(len(y)) + width + horizon - 1
train = target_time < 110
net = nn.Sequential(nn.Conv1d(1, 8, 3), nn.ReLU(), nn.Flatten(),
                    nn.Linear(8 * (width - 2), 1))
opt = torch.optim.Adam(net.parameters(), lr=0.01)
for _ in range(100):
    loss = (net(x[train]).squeeze(-1) - y[train]).square().mean()
    opt.zero_grad()
    loss.backward()
    opt.step()
with torch.no_grad():
    mae = (net(x[~train]).squeeze(-1) - y[~train]).abs().mean()
    persistence = (x[~train, 0, -1] - y[~train]).abs().mean()
assert torch.isfinite(mae) and torch.isfinite(persistence)
```

The model sees all twelve past observations but no target-time measurement. Because it produces only one forecast at the end of each window, valid convolutions within that window are safe. For outputs at every time step, use left-only padding or a causal mask.

A recursive multi-step forecaster feeds prior predictions back as inputs. Errors can compound. A direct multi-horizon head predicts each horizon together, at the cost of learning a broader output. Rolling-origin evaluation repeats the forecast from several dates and reports error by horizon. Prediction intervals need their own assessment: an interval advertised as 90 percent should contain roughly 90 percent of comparable future observations while remaining narrow enough to be useful.
