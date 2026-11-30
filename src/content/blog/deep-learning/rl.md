---
title: "Deep reinforcement learning and temporal-difference targets"
description: "Derive a Bellman target and learn action values from small replayable transitions."
category: "Deep learning"
---

## Labels that depend on future behavior

A supervised label is supplied by the dataset. In reinforcement learning, an action changes the next state and can affect rewards far in the future. A policy chooses actions from states. A value function predicts discounted future return. Q(s,a) estimates the return from taking a in s and then following a specified policy. Q-learning trains toward r + γ max Q(next state, action), omitting the future term at a true terminal transition.

Consider three positions in a line. Reaching the far right ends the episode and gives reward one. Moving elsewhere gives zero. With discount 0.9, moving right from the start is worth 0.9 under the optimal policy. Moving right from the middle is worth one.

## Learn from a complete tiny transition table

```python
import copy
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(5)
# Each tuple is (state, action, reward, next_state, terminal).
data = [(0,0,0,0,0), (0,1,0,1,0), (1,0,0,0,0), (1,1,1,2,1)]
s, a, r, nxt, done = torch.tensor(data).T
def features(index):
    return F.one_hot(index, 3).float()

q = nn.Sequential(nn.Linear(3, 12), nn.ReLU(), nn.Linear(12, 2))
target = copy.deepcopy(q)
opt = torch.optim.Adam(q.parameters(), lr=0.02)
for step in range(200):
    pred = q(features(s)).gather(1, a[:, None]).squeeze(1)
    with torch.no_grad():
        expected = r + 0.9 * (1 - done) * target(features(nxt)).amax(1)
    loss = F.smooth_l1_loss(pred, expected)
    opt.zero_grad()
    loss.backward()
    opt.step()
    if step % 10 == 0:
        target.load_state_dict(q.state_dict())
assert q(features(torch.tensor([0,1]))).argmax(1).tolist() == [1,1]
```

The target network changes less frequently to reduce moving-target instability. Replay in a larger system samples past transitions to reuse experience and reduce correlation. The tiny table above covers all actions, so it bypasses exploration. An online agent must choose when to explore to discover missing alternatives. A horizon imposed by a data collector can truncate an episode without the environment actually terminating; whether to bootstrap depends on that distinction.

Policy gradients instead increase log probability of sampled actions when their returns exceed a baseline. An actor–critic learns a policy and a value estimator. Reward design determines what behavior is favored. During evaluation, report actual task outcomes as well as reward; an easy-to-maximize proxy can reward the wrong policy.
