---
title: "Linear models, neighbors, margin classifiers and trees"
description: "Compare four ways of turning measured features into a prediction."
category: "machine-learning"
---

## Linear and logistic models

A linear regressor sums weighted features plus an intercept. If a fitted model assigns 0.4 minutes of editing per minute of audio and an intercept of two, a ten-minute recording gets a six-minute prediction. Extrapolation continues that line outside the training range, whether or not the relationship remains plausible. Residuals plotted against duration can reveal curvature and changing error spread.

Logistic regression turns a weighted score into a probability using a sigmoid. A score of zero gives 0.5; a score near 2.2 gives roughly 0.9. Cross-entropy penalizes confident incorrect predictions strongly. The class threshold can be adjusted after fitting. Class weights change the fitting objective itself, so a weighted model may require recalibration before interpreting scores as event frequencies.

## Neighbors and margins

A k-nearest-neighbors classifier stores training examples and votes among nearby examples at prediction time. With three neighbors labeled A, A and B, majority vote returns A. Changing feature units can change the neighbors. Standardizing using training statistics places duration and volume on more comparable scales. Large k smooths the boundary but can erase a small minority region.

A support vector classifier chooses a separating boundary with a margin. Its C setting trades a wider margin against penalties for training violations. A radial-basis kernel permits curved boundaries; gamma controls how local each example's influence is. With high gamma and high C the model can form narrow islands around individual training points. Validate settings together.

## Trees and ensembles

A classification tree chooses splits that make child groups more homogeneous. A duration split followed by a confidence split captures an interaction. A small leaf with three examples can easily appear pure by chance. Minimum leaf size reduces this risk.

A random forest reduces sensitivity to individual trees by combining trees trained on resampled observations and random feature subsets. Boosting instead builds a sequence in which later trees use loss-gradient information to improve the current ensemble. Depth, learning rate and number of rounds interact. A lower learning rate often needs more rounds. A held-out curve helps decide when additional trees stop improving generalization.

## What to compare

Fit preprocessing within each training fold. Record the same metrics, validation groups, latency and model size for every family. A complex classifier that wins on random clips can lose when the validation split contains entirely new speakers. The split defines which engineering question the comparison answers.
