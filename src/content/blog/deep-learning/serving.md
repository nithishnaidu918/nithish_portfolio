---
title: "Serving a text classifier: publish the prediction contract"
description: "Reconstruct preprocessing, weights and label order and test the public inference function."
category: "Deep learning"
---

## A checkpoint is only part of the model

Suppose index zero meant “question” during training and “statement” at serving time. The weights and logits can be identical while every displayed label changes. A prediction artifact should specify weights, architecture dimensions, tokenization, vocabulary, class order and input limits. A finite maximum length changes which evidence reaches the model and belongs in the public contract.

The compact example below packages and reloads a classifier entirely in memory. It uses fixed demonstration weights so the expected answer is known before serialization. Larger models obtain their weights through training; the contract test serves the same purpose. Empty input receives an explicit error because taking a mean across zero words would return an invalid value.

## Run an inference round trip

```python
import io
import torch
from torch import nn

class TextClassifier(nn.Module):
    def __init__(self, vocabulary_size, width, classes):
        super().__init__()
        self.words = nn.Embedding(vocabulary_size,width)
        self.head = nn.Linear(width,classes,bias=False)
    def forward(self, ids):
        return self.head(self.words(ids).mean(1))

vocab = {"<unk>":0, "when":1, "ready":2}
labels = ["question","statement"]
net = TextClassifier(len(vocab),2,len(labels))
with torch.no_grad():
    net.words.weight.copy_(torch.tensor([[0.,0.],[2.,0.],[0.,2.]]))
    net.head.weight.copy_(torch.eye(2))
buf = io.BytesIO()
torch.save(dict(weights=net.state_dict(), vocab=vocab, labels=labels,
                width=2, max_tokens=32, tokenizer="lower-split-v1"), buf)
buf.seek(0)
bundle = torch.load(buf, map_location="cpu", weights_only=True)
loaded = TextClassifier(len(bundle["vocab"]),bundle["width"],len(bundle["labels"]))
loaded.load_state_dict(bundle["weights"])
loaded.eval()

@torch.inference_mode()
def predict(text):
    assert bundle["tokenizer"] == "lower-split-v1"
    words = text.lower().split()[:bundle["max_tokens"]]
    if not words:
        raise ValueError("empty input")
    ids = [bundle["vocab"].get(w,0) for w in words]
    index = loaded(torch.tensor([ids])).argmax(-1).item()
    return bundle["labels"][index]

assert predict("WHEN") == "question"
assert predict("ready") == "statement"
```

A request containing only unknown words gives an uninformative representation in this example. A production system should define its behavior for that case and measure how often it occurs. Batching variable-length inputs requires a mask in mean pooling; including padding would change a sentence's representation depending on its neighbors in the batch.

Measure response latency at representative lengths, batch sizes and concurrency. Record both median and tail latency. A new model can improve mean quality but regress for a language or length group. Compare the candidate with the current release on the same requests, retain the artifact version with each result, and restore the complete earlier bundle if a rollback is needed.
