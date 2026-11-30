---
title: "What happens between pretraining and an LLM response"
description: "Connect next-token training to instruction tuning, preference learning, efficient adaptation and serving."
category: "llm"
---

## What each stage teaches

Pretraining repeatedly predicts tokens in large text collections. This teaches statistical regularities, including syntax and associations. It does not supply a built-in database of verified claims. Instruction tuning then trains on examples formatted as requests and desired responses. The chat template serializes roles and message boundaries into the format used during training. A mismatch can degrade responses even with identical weights.

Preference learning adds a different signal. For one request, an annotator prefers response A over B. A reward model can learn to score such pairs and guide later optimization. Direct preference optimization instead uses preference pairs and a reference policy in its training objective. Preferences encode the quality criteria and biases of the collected comparisons.

## Which parameters change

Full fine-tuning updates the model's trainable weights. LoRA freezes a base matrix and learns a low-rank update expressed through two smaller matrices. The adapter is smaller to store and train, although inference still needs the compatible base model. Quantization stores weights or activations with reduced precision. It can save memory at the cost of some numerical fidelity. Neither method automatically supplies up-to-date meeting records. Retrieval supplies those at request time.

## A request at inference time

The server tokenizes the prompt and processes it in a prefill stage. During decoding, a key-value cache reuses earlier attention keys and values. This avoids recomputing much of the prefix for every new token. Longer contexts and more simultaneous requests consume more cache memory. Time to first token and time per generated token therefore capture different bottlenecks.

Temperature rescales logits before sampling. Top-p sampling retains a set of likely tokens whose cumulative probability reaches a chosen threshold. These controls change variation. They do not verify a factual answer. For extraction, measure field accuracy and schema validity. For open-ended summaries, judge unsupported claims, omissions and usefulness separately.
