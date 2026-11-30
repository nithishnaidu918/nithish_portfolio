---
title: "How Git records and shares an AI project"
description: "Follow a file through a commit, a branch, a merge and a push."
category: "git"
---

## Three versions of one file

Suppose train.py contains a baseline model. Editing it changes the working tree. Running `git add train.py` copies that version into the index. Editing the learning rate afterward changes the working tree again. At that moment `git diff` shows the learning-rate edit, while `git diff --staged` shows what the next commit would contain.

A commit records a snapshot and its parent. Unchanged file contents can share stored objects across commits. A branch is a movable name for a commit. HEAD usually points to the current branch. Committing advances that branch without moving any other branch.

## Divergence and integration

Imagine main and an experiment branch start at A. Main gains B, while the experiment gains C. A merge compares their common ancestor A with B and C. Independent edits can combine automatically. Conflicting changes to the same logic need a human decision about intended behavior. A merge commit can preserve both parents. Rebasing instead replays the experiment's changes on B, creating new commit identities.

## Local and remote history

Fetch downloads remote history and updates remote-tracking names such as origin/main. Push asks the remote to advance a branch. If someone pushed an unrelated new tip first, a normal push rejects an update that would discard it. Fetching and integrating the newer work resolves that divergence. A DNS failure happens earlier: Git cannot contact the host, regardless of the contents of the commit.

## Reproducing a model run

A source commit identifies code. Reproducing a run also requires the dataset version, dependency versions, preprocessing configuration and model artifact. Store their identifiers alongside evaluation results. When a released change is wrong, reverting creates a new commit that undoes its effect while preserving the shared history.
