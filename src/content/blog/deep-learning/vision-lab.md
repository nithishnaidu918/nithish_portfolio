---
title: "A reproducible fast.ai image pipeline from raw pixels"
description: "Create a small labeled corpus and follow it from a file to an exported classifier."
category: "Deep learning"
---

## The data contract

This lab uses generated circles and squares so the complete image pipeline can run without downloading a model or dataset. Each shape has a class label and a corresponding binary mask. The next segmentation chapter uses the same images. Run the snippet in a fresh Python session with fastai, torchvision and Pillow installed. It writes only inside a newly created temporary directory. Keep the session open to reuse its paths.

The task is deliberately narrow. Randomizing position and radius means the classifier must recognize shape across those changes. White shapes always have the same foreground color, so this corpus cannot measure robustness to lighting or skin tone. It demonstrates the pipeline, not sign-language accuracy.

```python
from pathlib import Path
from tempfile import mkdtemp
from random import Random
from PIL import Image, ImageDraw
from fastai.vision.all import (
    CategoryBlock, DataBlock, GrandparentSplitter, ImageBlock, Resize,
    accuracy, get_image_files, parent_label, resnet18, vision_learner
)

root = Path(mkdtemp(prefix="shape-course-"))
rng = Random(17)
for split, size in [("train", 64), ("valid", 24)]:
    for i in range(size):
        label = ("circle", "square")[i % 2]
        x, y, edge = rng.randint(2, 13), rng.randint(2, 13), rng.randint(14, 29)
        box = (x, y, x + edge, y + edge)
        mask = Image.new("L", (48, 48), 0)
        draw = ImageDraw.Draw(mask)
        if label == "circle":
            draw.ellipse(box, fill=1)
        else:
            draw.rectangle(box, fill=1)
        rel = Path(split) / label / f"{i}.png"
        for group, image in [("images", mask.point(lambda p: p * 255).convert("RGB")),
                             ("masks", mask)]:
            path = root / group / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            image.save(path)

block = DataBlock(blocks=(ImageBlock, CategoryBlock), get_items=get_image_files,
                  splitter=GrandparentSplitter(train_name="train", valid_name="valid"),
                  get_y=parent_label, item_tfms=Resize(48))
dls = block.dataloaders(root / "images", bs=8, num_workers=0)
learn = vision_learner(dls, resnet18, pretrained=False, metrics=accuracy)
learn.fit_one_cycle(2, 1e-3)
item = next((root / "images" / "valid").rglob("*.png"))
label, index, probabilities = learn.predict(item)
assert len(probabilities) == 2
```

A file path becomes an RGB tensor, and its parent folder becomes an integer class ID. The learner associates those IDs with its vocabulary. The last vector returned by predict follows that order. An untrained backbone avoids the download and allows all parameters to learn. With so few examples, the result is useful for checking data flow, while its validation score will vary.

For transfer learning on real images, pretrained weights supply an initial feature extractor. A new classification head starts with random parameters. Training the head first limits disruption to useful features. Unfreezing then permits features to adapt to the target domain. Preserve inference transforms and class order when exporting. Otherwise the same numerical output can acquire a different label after deployment.
