---
title: "Reading a repository from the first snapshot"
description: "Understand repositories, branches, remotes, ignore rules and the commands that inspect them."
category: "git"
---

## What lives in a repository

A working directory contains the source files a developer edits. Git keeps history and repository metadata under .git. A clone creates a local copy of the repository history and ordinarily configures the source as a remote called origin. The name main identifies a branch. The expression origin/main is the local record of the remote branch at the last relevant update.

## Read a status report

A status line showing a modified tracked file means its contents differ from a recorded version. A new Markdown lesson appears as untracked until added. An ignored build directory such as dist can contain a complete rendered site while producing no ordinary untracked-file entry. Editing generated HTML there will not update the source lesson and a later build can replace the edit.

A typical publishing sequence is:

```shell
git status
git add src/content/blog
git diff --staged
git commit -m "Add study lessons"
git push origin main
```

The first line inspects. The second selects the source changes under one path. The third displays the staged content for review. The fourth records a local snapshot. Only the last command asks another repository to accept the branch update. A hosting service connected to GitHub receives a deployment trigger only after the remote update succeeds.

## Find the change that introduced a behavior

The log lists commits reachable from the current branch. A file-specific log narrows the history to commits affecting that path. A diff between two revisions answers what changed. If a site lost a course link, comparing the listing file between the last working commit and the current commit is more precise than searching generated HTML. A commit message provides context, while the actual diff records the change.
