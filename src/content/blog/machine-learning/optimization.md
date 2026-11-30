---
title: "How tuning changes what a model learns"
description: "Explain optimization, regularization, preprocessing and threshold selection through concrete failure modes."
category: "machine-learning"
---

## Learning parameters versus choosing settings

A learned coefficient describes how a feature contributes to a prediction. A hyperparameter changes how the fitting procedure finds those coefficients. In gradient descent the model predicts on a batch, computes a loss and moves parameters a small distance against the gradient. Too large a learning rate can overshoot repeatedly. Too small a rate makes a short training run appear stuck. Comparing training and validation curves over time helps distinguish slow convergence from overfitting.

L2 regularization penalizes large coefficient magnitudes. L1 can drive some coefficients to zero. Feature scale changes the effective penalty: measuring duration in seconds instead of hours changes how large a coefficient must be to express the same effect. Fitting a scaler inside each training fold keeps that decision independent of validation data.

## Trees, interactions and missing values

Suppose low confidence predicts human review mainly on long meetings. A tree can first split on length and then on confidence. A linear model would need an interaction feature to express a comparable conditional effect. Increasing tree depth permits more interactions but creates smaller leaf samples. Minimum leaf size can prevent a single unusual recording from defining a rule. For missing values, use an estimator with documented missing-value handling or fit an imputer inside the pipeline. Distinguish an absent microphone reading from a measured value of zero.

## Select a threshold after fitting

Imagine 100 predictions near 0.8. If only 55 correspond to positive cases, those scores are overconfident in that region. Calibration compares predicted probabilities with observed frequencies. Ranking quality can remain good even when probability estimates are poor. A threshold set for 80 percent precision last month may produce a different workload after prevalence changes.

Grid search tests chosen combinations. Random search samples a budget of settings and can explore more distinct values of an important parameter. Compare on identical folds and record variance across them. For chronological data, fit on earlier periods and validate on later periods. Otherwise the evaluation can reward a model for seeing patterns from the future.
