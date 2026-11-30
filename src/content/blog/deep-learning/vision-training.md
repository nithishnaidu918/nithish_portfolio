---
title: "How fast.ai fine-tunes an image classifier"
description: "Follow an image batch through preprocessing, a pretrained backbone and validation."
category: "deep-learning"
---

## What enters the network

A batch of 16 RGB images resized to 224 by 224 is typically represented in PyTorch as a tensor of shape (16, 3, 224, 224). A convolution reuses a learned local filter at many positions. Early layers can respond to edges and textures. Later layers combine these patterns over larger regions. Pooling aggregates spatial information so a classification head can produce one score per label.

A ResNet block adds a transformed representation back to a shortcut representation. The shortcut helps gradients travel through many layers. A pretrained backbone starts with features learned from another dataset. Fine-tuning adjusts them to the new image distribution.

## What fast.ai assembles

```python
from fastai.vision.all import *

data = DataBlock(
    blocks=(ImageBlock, CategoryBlock),
    get_items=get_image_files,
    splitter=GrandparentSplitter(train_name="train", valid_name="valid"),
    get_y=parent_label,
    item_tfms=Resize(224),
)
loaders = data.dataloaders("signs", bs=16)
learner = vision_learner(loaders, resnet18, metrics=accuracy)
learner.fine_tune(3)
```

This layout expects paths such as signs/train/open/image.jpg and signs/valid/open/image.jpg. The parent folder supplies the class. The grandparent supplies the split. Assign signers to folders before constructing the loaders. Otherwise a high validation score can reflect recognition of the signer or room.

## What changes during training

For each image, the head produces logits. Cross-entropy penalizes low probability on the correct class. Backpropagation computes gradients and the optimizer updates trainable weights. Fine-tuning starts with a head-training phase and then allows the backbone to adapt. A large learning rate can erase useful pretrained features. A very small rate can leave the new head poorly adapted.

Augmentation should preserve meaning. Cropping away fingertips can remove the distinguishing feature. Mirroring may change an asymmetric label. Validation should reflect real inputs and use stable preprocessing. A confusion matrix can reveal two visually similar signs even when overall accuracy looks high. Static photographs support classification of visible handshapes. Signs distinguished by motion require a sequence carrying temporal information.
