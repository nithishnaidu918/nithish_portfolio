---
title: "Conflicts, recovery, tags and release history"
description: "Trace two competing changes through integration and recovery."
category: "git"
---

## Why a merge conflicts

Suppose a course title originally reads “Study notes.” One branch changes it to “Study blogs” and another changes it to “Learning journal.” Git can see both edits but cannot infer the intended public name. The common ancestor explains what each author changed. Selecting the intended title and staging the resolved file records the choice in the merge. Inspect the surrounding navigation too: a text conflict may be resolved while a related link still points to an old route.

## Merge, rebase and revert

A merge preserves the parents of two lines of development. Rebase replays changes on a new parent, which produces different commit IDs even when file content is identical. Rebasing a private topic branch can simplify integration. Rewriting a branch that collaborators already used changes the ancestry on which their work depends.

Revert adds a new commit that reverses a selected change. It preserves a readable history for a shared release. Restore can copy file content from another revision into the working tree. Reset changes the commit a branch points to and, depending on the mode, can also change the index and working tree. Choosing among these depends on whether the goal concerns file contents, shared history or local branch position.

## Name and find a release

A tag names a particular revision and can identify which source version served a production model. A branch normally moves as development continues. When a regression appeared between a known good and bad commit, bisect uses repeated good-or-bad observations to narrow the interval. Its conclusion depends on a reproducible check. A flaky metric or missing dataset can falsely implicate a commit, so record dependency and data versions alongside the code revision.
