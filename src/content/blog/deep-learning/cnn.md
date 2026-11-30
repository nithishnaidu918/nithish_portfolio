---
title: "CNNs for images with fast.ai"
description: "Trace filters, channels, stride and pooling through a convolutional classifier."
category: "deep-learning"
---

## How a filter sees a handshape

Imagine a grayscale image patch with three identical rows [0, 0, 1]. Apply a filter whose three rows are [−1, 0, 1]. Multiplying aligned entries and summing gives 3. A uniformly bright patch gives 0 because the weights cancel. The filter responds to a particular edge direction. Training learns such weights from data. Sliding the same filter across the image reuses the detector wherever that edge occurs.

A 3-by-3 convolution on RGB data uses three input channels. With 16 output channels it has 3 × 3 × 3 × 16 = 432 filter weights, plus 16 optional biases. The number of weights is independent of image width. That sharing is one reason CNNs can learn useful local patterns efficiently.

## Follow the shapes

A batch of eight 64-by-64 RGB images starts at [8, 3, 64, 64]. A 3-by-3 convolution with stride one, padding one and 16 filters outputs [8, 16, 64, 64]. A 2-by-2 pool with stride two reduces this to [8, 16, 32, 32]. Pooling summarizes neighboring activations. Repeated downsampling gives later units a larger effective field of view, but can erase small fingertip differences.

A residual block learns a change to its input and adds a shortcut. When shapes differ, the shortcut needs a projection or another compatible transformation. The shortcut lets information and gradients pass through a deep stack. Global pooling summarizes the last feature map, and the classification head turns the summary into one score per handshape.

## Reading a trained fast.ai model

The learner from the image training chapter provides these inspection tools:

```python
from fastai.vision.all import ClassificationInterpretation

images, labels = learner.dls.valid.one_batch()
scores = learner.get_preds(dl=[(images, labels)])[0]
interpretation = ClassificationInterpretation.from_learner(learner)
interpretation.plot_confusion_matrix()
```

For 16 validation images and four classes, scores has shape [16, 4]. The column order follows the vocabulary in learner.dls.vocab. A confusion matrix counts true classes by predicted class. If two signs repeatedly swap, compare their validation images at the size the network actually sees. A crop can erase a thumb position even when the original image clearly contains it.

## Classification, localization and segmentation

Classification returns a label for an image. Localization estimates where an object appears. Segmentation predicts a label at each pixel and therefore needs aligned image-mask pairs. A horizontal flip or crop must affect both inputs consistently. fast.ai's segmentation data loaders and unet_learner pair a downsampling encoder with a decoder that restores spatial resolution. Skip connections supply finer detail to the decoder. A classifier trained on one label per image never received those pixel-level targets.
