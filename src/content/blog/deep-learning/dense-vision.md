---
title: "Segmentation, detection and measuring spatial errors"
description: "Train a fast.ai U-Net and derive pixel overlap and bounding-box overlap."
category: "Deep learning"
---

## Predicting a map instead of a label

In the fast.ai shapes lab, a classifier can predict “circle” while having little incentive to locate every boundary. Semantic segmentation assigns a class to each pixel. Its target is a mask of integer IDs with shape [B,H,W], while scores have shape [B,C,H,W]. Image and mask must undergo the same geometric transformation. Nearest-neighbor interpolation preserves categorical mask values; ordinary color interpolation can create invalid classes.

U-Net combines an encoder that aggregates context with a decoder that upsamples features. Skip connections bring high-resolution features from the encoder to the matching decoder stage. These help recover object boundaries that are difficult to reconstruct from the deepest, coarsest representation.

## Train on the masks created in the shapes lab

```python
from fastai.vision.all import (
    DataBlock, ImageBlock, MaskBlock, GrandparentSplitter,
    get_image_files, resnet18, unet_learner
)

def mask_for(path):
    return root / "masks" / path.relative_to(root / "images")

seg = DataBlock(
    blocks=(ImageBlock, MaskBlock(codes=["background", "shape"])),
    get_items=get_image_files, get_y=mask_for,
    splitter=GrandparentSplitter(train_name="train", valid_name="valid"),
)
seg_dls = seg.dataloaders(root / "images", bs=4, num_workers=0)
model = unet_learner(seg_dls, resnet18, pretrained=False)
model.fit_one_cycle(1, 1e-3)
probs, targets = model.get_preds()
pred, truth = probs.argmax(1).eq(1), targets.eq(1)
intersection = (pred & truth).sum()
union = (pred | truth).sum()
iou = intersection.float() / union.clamp_min(1)
```

If the prediction covers 12 foreground pixels, the true mask covers 10 and eight overlap, IoU = 8/(12+10−8) = 4/7. Dice = 16/22. A background-only model can obtain high pixel accuracy when objects are tiny. Report foreground overlap and define how empty masks count. This code pools pixels across validation images, so large objects contribute more than small ones.

## Detection changes both targets and evaluation

Detection predicts a variable number of class-labeled boxes. A typical objective combines classification with coordinate regression. Two boxes [0,0,4,4] and [2,0,6,4] have areas 16 each and intersection area eight, giving IoU one third. Detection evaluation matches predictions to ground truth subject to a class and overlap threshold. A duplicate prediction can count as a false positive even when it overlaps a real object. Ranking by confidence traces a precision–recall curve; average precision summarizes it. Instance segmentation adds a separate mask for each object, which semantic segmentation alone cannot distinguish when neighboring objects share a label.
