---
title: "Review a change before committing"
description: "A working tree holds edits while the index holds the snapshot prepared for the next commit."
category: "Git"
---

A working tree holds edits while the index holds the snapshot prepared for the next commit. If you edit a file again after staging it, the next commit includes the earlier staged version until you stage the new edit.

## Worked example

If a README gains line A before staging and line B afterward, the staged diff contains A and the working-tree diff contains B. Committing at this point records A. Line B remains a local edit available for a later commit.
