---
title: "Measure a baseline before training"
description: "In a validation set with 90 ordinary examples and 10 rare ones, predicting the ordinary class every time gives 90 percent accuracy."
category: "Machine learning"
---

In a validation set with 90 ordinary examples and 10 rare ones, predicting the ordinary class every time gives 90 percent accuracy. It also misses every rare case. A baseline makes this failure visible before model tuning.

## Worked example

The constant classifier gives 90 true negatives, ten false negatives and zero true positives. A model with eight true positives and five false positives instead achieves precision 8/13 and recall 8/10. A reviewer receives 13 alerts and misses two rare cases.
