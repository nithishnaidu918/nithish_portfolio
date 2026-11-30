---
title: "Clustering, dimensionality reduction and anomaly detection"
description: "Learn what unlabeled models optimize and how to interpret their outputs."
category: "machine-learning"
---

## K-means and density-based clustering

K-means starts with centers, assigns each point to its nearest center and replaces centers with the mean of their assigned points. For one-dimensional durations [2, 4, 20, 24], assignments [2, 4] and [20, 24] give centers 3 and 22. A new duration of 18 lies closer to 22. This example has clean separation. Real clusters can have unequal spread, curved shapes or outliers that pull a center away from typical observations.

DBSCAN instead connects dense neighborhoods and can leave isolated samples marked as noise. The neighborhood radius depends on feature scale. Too small a radius fragments a dense group; too large a radius merges distinct groups. A noise label describes the algorithm's density criterion. It does not establish that a recording is corrupt.

## Principal components

Two features can measure almost the same thing, such as audio length in seconds and the approximate number of frames. PCA centers observations and finds orthogonal directions ranked by variance. Projecting onto the leading directions produces a lower-dimensional representation. Standardizing first changes the question from variance in original units to variance relative to feature spread. A rare but predictive distinction can disappear if it lies along a low-variance direction.

## Interpreting anomalies

An isolation forest repeatedly splits features at random thresholds. A point easy to isolate tends to have a shorter path across trees. Anomaly scores rank unusual records. Converting scores to alerts requires a threshold chosen for the actual review workload. A new microphone may appear unusual while producing excellent audio. Review examples across score bands and monitor changes after deployments. Fit all transformations on the reference population to preserve a meaningful comparison over time.
