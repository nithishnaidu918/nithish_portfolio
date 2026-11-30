---
title: "ResNet, depthwise convolutions, ConvNeXt and vision transformers"
description: "Compare what each architecture assumes about locality, depth and image size."
category: "Deep learning"
---

## What changes when a CNN gets deeper?

A sequence of two stride-one 3×3 convolutions sees a 5×5 neighborhood away from boundaries. It also introduces an intermediate nonlinearity. Downsampling increases the distance between neighboring feature positions in original pixels. A residual block adds a learned change F(x) to a shortcut x. Its derivative includes an identity path, giving gradients a direct route through the stack. When resolution or channel count changes, a projection can make the shortcut compatible. [He et al., Deep Residual Learning](https://arxiv.org/abs/1512.03385)

A standard 3×3 convolution from 32 to 64 channels needs 18,432 weights. A depthwise layer filters each channel independently using 288 weights, then a 1×1 layer mixes channels using 2,048 weights. The factorization changes the family of available linear maps. Fewer arithmetic operations do not guarantee lower latency on every device: memory access and kernel implementations matter.

## Patches and attention

A vision transformer partitions an image into patches and projects each patch to a vector. Position information distinguishes an eye near the top of an image from one near the bottom. Attention connects distant patches in one layer. With 224×224 images and 16×16 patches, there are 196 patch tokens. Halving patch width quadruples the number of tokens and multiplies the number of attention-score pairs by sixteen. ConvNeXt retains a convolutional spatial hierarchy while using design choices such as large depthwise kernels and channel mixing.

## Compare fast.ai learners using the same split

Continue with dls from the preceding lab. For the larger backbones, use an appropriate input size and install timm. This code constructs each learner separately and runs an inference pass without downloading weights.

```python
from fastai.vision.all import Resize, vision_learner
import torch

larger = block.new(item_tfms=Resize(224)).dataloaders(
    root / "images", bs=2, num_workers=0
)
for arch in ("resnet18", "convnext_tiny", "vit_tiny_patch16_224"):
    learner = vision_learner(larger, arch, pretrained=False)
    images, labels = larger.valid.one_batch()
    learner.model.eval()
    with torch.inference_mode():
        logits = learner.model(images)
    assert logits.shape == (len(labels), 2)
```

This comparison checks interface compatibility, not accuracy. For a fair empirical comparison, match data split, training budget, augmentation, pretrained-data policy and input sizes or explicitly report their differences. Compare accuracy by class, memory at the intended batch size and latency after warm-up. For tiny labeled datasets, the availability of relevant pretrained features may matter more than the nominal architecture.
