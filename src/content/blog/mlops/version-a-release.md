---
title: "Record what went into a model release"
description: "Two runs of the same training script can use different datasets or preprocessing."
category: "MLOps"
---

Two runs of the same training script can use different datasets or preprocessing. A release record connects a prediction back to the model artifact, training data version, code revision and evaluation results.

## Worked example

If version B regresses on accented speech, the release record identifies the previous model and the tokenizer that goes with it. Restoring weights with a different vocabulary can silently scramble inputs even when model loading succeeds.
