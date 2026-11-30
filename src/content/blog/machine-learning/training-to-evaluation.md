---
title: "How a model learns and how to tell whether it worked"
description: "Follow a prediction problem through dataset design, model selection, tuning and evaluation."
category: "machine-learning"
---

## Define the prediction before collecting features

Suppose a meeting service predicts whether a transcript will need manual correction. One training row represents one transcript. The label comes from a completed human review. Features available when the transcript arrives might include language, duration and the recognizer's confidence. The eventual number of human edits would reveal the answer and leak future information.

A regression model predicts a quantity such as correction time. A classifier predicts a category or score such as the likelihood of needing review. Clustering groups similar records without labels. A cluster number has no inherent meaning until someone examines representative records.

## Separate learning from measurement

Split by the entity that must generalize. Randomly separating segments from the same meeting lets the model see the same voices and vocabulary on both sides. Grouping by meeting prevents that particular leak. A time split answers another question: how well will a model trained on older audio perform on future meetings?

Fit missing-value replacements, category encoders and scalers on the training set. Reuse the fitted transformations for validation and inference. A pipeline keeps the order consistent. Standardization matters for distance-based models because large numerical ranges otherwise dominate distance. A tree splitting on one feature at a time usually needs no such scaling.

## Choose a model family

Linear regression learns additive changes in a numeric target. Logistic regression converts a weighted feature sum into a score between zero and one. Both provide useful baselines. A decision tree partitions examples into regions using feature thresholds. Deep trees can isolate noise. A random forest averages trees trained with randomness to reduce variability. Gradient boosting fits successive trees that correct errors made so far. Learning rate and tree depth control how aggressively it fits.

Nearest neighbors predicts from nearby training examples and needs a meaningful distance. K-means alternates between assigning points to centers and updating centers. PCA projects data onto directions of high variance. A high-variance direction can describe recording conditions while telling very little about the target.

## Read the operating point

Out of 100 transcripts, 10 truly need review. A model flags 12 and finds eight of the ten. Precision is 8/12, about 67 percent. Recall is 8/10, or 80 percent. The team reviews four unnecessary transcripts and misses two. Lowering the threshold typically sends more items for review. The right trade-off depends on review capacity and the consequences of misses.

For correction time, mean absolute error has the original unit, such as minutes. Squared error gives large misses more influence. Compare against a simple baseline, such as predicting the median training time for every meeting.

## Tune, release and monitor

Use validation folds to choose settings and reserve an untouched test set for the final estimate. Strong training results with weak validation results suggest overfitting or a distribution mismatch. Weak results on both can indicate insufficient features, underfitting or inconsistent labels. Evaluate by language and audio condition because an overall average can conceal a failing group. After release, track input changes and compare predictions to delayed human labels.
