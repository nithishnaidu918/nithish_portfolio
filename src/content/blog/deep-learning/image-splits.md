---
title: "Design a fair sign-image validation set"
description: "Adjacent frames from one sign-language clip can look almost identical."
category: "Deep learning for images"
---

Adjacent frames from one sign-language clip can look almost identical. A random frame split can reward memorizing a background or a signer. For a static handshape classifier intended for new signers, reserve entire signers for validation.

## Worked example

With signers A, B and C, assigning all of C to validation measures transfer to an unseen signer. A class seen only in C is also an unseen class, so the score mixes two problems. Checking class coverage by signer reveals this before training.
