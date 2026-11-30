---
title: "Speech features, alignment and CTC decoding"
description: "Turn a waveform into acoustic frames and compute a loss without frame-level transcripts."
category: "Deep learning"
---

## What enters a speech model?

At 16 kHz, one second contains 16,000 amplitude measurements. A short-time Fourier transform windows the signal and decomposes each frame into frequencies. A longer window improves frequency resolution but smears events in time. A hop of 160 samples advances 10 milliseconds per frame. Mel filter banks aggregate spectral energy into bands; taking logs compresses dynamic range. Preserve sampling rate and feature normalization at inference because a mismatch changes the effective frequencies the network sees.

A spoken transcript supplies labels in order but usually does not say which frame corresponds to which character. Connectionist temporal classification introduces a blank symbol and sums probability over all frame-level paths that collapse to the target. Collapse consecutive repeats first, then remove blanks. The path A,A,blank,A becomes AA, while A,A,A becomes A. Adjacent identical target symbols therefore need a separating time step.

## A PyTorch speech loss from a synthetic waveform

```python
import torch
from torch import nn

torch.manual_seed(11)
rate = 16000
time = torch.arange(rate).float() / rate
wave = torch.sin(2 * torch.pi * 440 * time)
spec = torch.stft(wave, n_fft=400, hop_length=160,
                  window=torch.hann_window(400), return_complex=True)
frames = spec.abs().clamp_min(1e-5).log().T[:, None, :]
encoder = nn.GRU(frames.size(-1), 16)
head = nn.Linear(16, 4)  # ID zero is blank
states, _ = encoder(frames)
log_probs = head(states).log_softmax(-1)
loss = nn.CTCLoss(blank=0)(log_probs, torch.tensor([1,2]),
                           torch.tensor([len(frames)]), torch.tensor([2]))
loss.backward()
assert torch.isfinite(loss)
```

The sinusoid has no real transcript. The example demonstrates differentiable alignment and tensor conventions. CTC takes [frames, batch, labels] log probabilities and true input and target lengths. Padding must not silently change those lengths. If there are fewer frames than a valid path requires, the target has zero probability. Simply suppressing infinite losses hides a preprocessing error.

Greedy decoding chooses one best path before collapsing it. The most probable output sequence may collect probability from several different paths, so beam search can return another answer. Word error rate counts substitutions, insertions and deletions relative to reference word count. Segment metrics by speaker and language, and measure latency separately for streaming systems.
