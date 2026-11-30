---
title: "Python for a transcript pipeline"
description: "Follow a record from a JSON file through validation, transformation and testing."
category: "python"
---

## From bytes to Python objects

A file on disk contains bytes. Opening it with an encoding tells Python how to decode those bytes into text. JSON gives the text a structure. A JSON array becomes a list, an object becomes a dictionary and `null` becomes `None`. A string containing digits stays a string until you convert it. That matters when sorting timestamps: as strings, “10” comes before “2”.

Suppose a transcript contains these two records:

```json
[{"speaker":"Mira","text":"ship Friday"},{"speaker":"Mira","text":"after review"}]
```

## Functions and collections

A list preserves the sequence of utterances. A dictionary answers a different question: how many words belong to each speaker? The function below accepts an iterable, so the same logic works for a list in memory or a stream of records.

```python
def words_by_speaker(rows):
    totals = {}
    for row in rows:
        speaker = row["speaker"]
        words = row["text"].split()
        totals[speaker] = totals.get(speaker, 0) + len(words)
    return totals
```

On the first record, the lookup returns its default of zero. On the second, it returns two. The final result is `{"Mira": 4}`. Whitespace splitting counts words by a simple convention. A language model's tokenizer can split the same sentence differently.

## Boundaries, failures and tests

```python
import json
from pathlib import Path

with Path("transcript.json").open(encoding="utf-8") as source:
    rows = json.load(source)
counts = words_by_speaker(rows)
```

The context manager closes the file even if decoding fails. A missing file, malformed JSON and a record missing its speaker are three distinct errors. Reporting which stage failed makes the pipeline diagnosable. Silently treating all three as an empty meeting would produce a convincing but incorrect result.

A pure transformation is easy to check: `assert words_by_speaker([]) == {}` covers an empty transcript without touching the filesystem. For a large corpus, newline-delimited JSON lets a generator yield one decoded record at a time. The aggregation then needs memory proportional to the number of distinct speakers, plus the current record.
