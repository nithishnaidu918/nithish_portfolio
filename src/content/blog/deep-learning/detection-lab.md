---
title: "Object detection with fast.ai: labels, coordinates and overlap"
description: "Train a two-head fast.ai model for one object per image and learn exactly where multi-object detection differs."
category: "Deep learning"
---

## What is predicted?

Use the shapes lab's images and masks. Each image contains exactly one object, so each label consists of a class and four normalized coordinates. A two-head model can predict its class and its box in one pass. Normalizing coordinates decouples the target scale from the original image width. Define boxes as left/top inclusive and right/bottom exclusive, matching Pillow's bounding box convention. The single-object assumption avoids target assignment and background proposals; this is a working baseline for a constrained detection problem.

## Build a fast.ai Learner with a joint loss

```python
from PIL import Image
import torch
from torch import nn
from torch.nn import functional as F
from torch.utils.data import Dataset
from fastai.vision.all import DataLoaders, Learner, get_image_files

class BoxData(Dataset):
    def __init__(self, split):
        self.paths = list(get_image_files(root / "images" / split))
    def __len__(self):
        return len(self.paths)
    def __getitem__(self, i):
        p = self.paths[i]
        with Image.open(p) as image:
            width, height = image.size
            rgb = torch.tensor(list(image.convert("RGB").getdata()))
            rgb = rgb.reshape(height,width,3).permute(2,0,1).float() / 255
        with Image.open(root / "masks" / p.relative_to(root / "images")) as mask:
            box = torch.tensor(mask.getbbox()) / torch.tensor([width,height,width,height])
        return rgb, torch.tensor(int(p.parent.name == "square")), box

class Detector(nn.Module):
    def __init__(self):
        super().__init__()
        self.body = nn.Sequential(nn.Conv2d(3, 8, 5, stride=2), nn.ReLU(),
                                  nn.AdaptiveAvgPool2d((4,4)), nn.Flatten())
        self.cls, self.box = nn.Linear(128,2), nn.Linear(128,4)
    def forward(self, x):
        h = self.body(x)
        corners = self.box(h).sigmoid().reshape(-1,2,2)
        box = torch.cat((corners.amin(1), corners.amax(1)), dim=-1)
        return self.cls(h), box

def detection_loss(pred, label, target):
    scores, box = pred
    return F.cross_entropy(scores,label) + 4 * F.smooth_l1_loss(box,target)

boxes = DataLoaders.from_dsets(BoxData("train"), BoxData("valid"),
                               bs=8, num_workers=0)
boxes.train.n_inp = boxes.valid.n_inp = 1
detector = Learner(boxes, Detector(), loss_func=detection_loss)
detector.fit_one_cycle(2, 1e-3)
```

The four-by-four feature grid preserves coarse position. Global average pooling would discard most direct spatial information. The box head orders its two predicted corners so width and height cannot become negative. The factor four weights coordinate error relative to category error; choose it on validation, then report both metrics separately.

A general detector must represent zero, one or many objects. Anchor-based designs assign candidate boxes to labeled objects and learn corrections. Set-prediction models match a fixed set of outputs to ground truth during training. Overlapping candidate predictions require an explicit matching policy in evaluation. Good class accuracy on the one-object baseline does not measure duplicate suppression or recall in crowded scenes.
