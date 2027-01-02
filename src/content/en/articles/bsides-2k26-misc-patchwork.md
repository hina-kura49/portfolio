---
title: "Images from gradients | BSides Algiers 2k26 Patchwork writeup"
summary: "A challenge about recovering the training images from gradients sent by 10 federated learning clients. A record of finding each position from the last layer's bias gradient, searching for images with matching gradients using L-BFGS, lining them up, and reading the text."
comment: "This one really shows that sending only gradients doesn't make you safe. Getting the training image back is a little scary."
---

A writeup of "Patchwork", a misc challenge from BSides Algiers 2k26 CTF. From a gradient computed on a single image, we recover that image (gradient inversion).

> Ten clients trained one model together. Nobody shared a picture, only gradients. Recover what they trained on.

- Target: none (solvable from the files alone)
- Files: `patchwork.zip` (707592 bytes). It contains `BRIEF.md`, `client.py`, `global.pt` and `updates/*.pt` (10 files)
- Tags: privacy, ai
- Flag: `shellmates{gr4d13nts_n3v3r_f0rg3t}`
  - Only `gr4d13nts_n3v3r_f0rg3t` could be read from the recovered image. Wrapping it in `shellmates{}` is a guess.

## First look

The key part of `BRIEF.md`:

```
Ten clients trained the same model for one round. Each one worked on a single picture and sent back a single gradient.

- `client.py`: the code they ran
- `global.pt`: the weights they all started from
- `updates/`: what they sent back, under random names

Know these before you start:
- Why a gradient computed on one example says so much about that example.
- What cross-entropy does to the last layer, for the right class and for all the others.
- Why a search that starts from noise does not always arrive.
```

The references are papers on federated learning (FedAvg), gradient inversion (DLG, iDLG), and learning by solving jigsaw puzzles.

`client.py` (an excerpt close to the full file):

```python
POSITIONS = 10

class LeNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.body = nn.Sequential(
            nn.Conv2d(1, 12, kernel_size=5, padding=2, stride=2), nn.Sigmoid(),
            nn.Conv2d(12, 12, kernel_size=5, padding=2, stride=2), nn.Sigmoid(),
            nn.Conv2d(12, 12, kernel_size=5, padding=2, stride=1), nn.Sigmoid(),
        )
        self.fc = nn.Sequential(nn.Linear(12 * 8 * 8, POSITIONS))

def local_update(net, patch, position):
    """patch: float tensor, 1x1x32x32, values in [0, 1]."""
    loss = F.cross_entropy(net(patch), torch.tensor([position]))
    return list(torch.autograd.grad(loss, net.parameters()))
```

What we can read from it:

- The input is a single 32×32 grayscale patch.
- The label is the "position" (0–9). So one image was cut into 10 pieces, each client held one piece, and the model was trained to guess "which position is this patch".
- What was sent back is 8 gradients (values that say which way to move the weights to reduce the error), one per parameter.

## Analysis

A gradient is not "the image itself". But a gradient computed on just one image carries almost all the information about that image.

- **The position (label) comes from the last layer.** With cross-entropy loss, the gradient of the last layer's bias is "predicted probability − target". Only the correct class gets "probability − 1", which is **negative**; all others are positive. The negative entry is the correct position (the iDLG idea).
- **The image comes out if we search for matching gradients.** Start from some image, and keep adjusting the image so that the difference between "the gradient computed on this image" and "the gradient that was sent" gets smaller (the DLG idea). The model uses Sigmoid activations, which are smooth, so this search works well.
- To guard against the third point in BRIEF (starting from noise does not always arrive), try several starting images.

## Solution

1. **Read the `.pt` files safely.** A `.pt` file is a zip that contains `data.pkl` (an index in pickle format) and `data/0` to `data/7` (raw numeric data). Loading a pickle can run code, so I did not load it. I only printed its contents as text with `pickletools` and checked the shapes.

   | File | Contents | Shape |
   |---|---|---|
   | `data/0`, `data/1` | weight and bias of the 1st convolution | (12,1,5,5), (12) |
   | `data/2`, `data/3` | 2nd convolution | (12,12,5,5), (12) |
   | `data/4`, `data/5` | 3rd convolution | (12,12,5,5), (12) |
   | `data/6`, `data/7` | weight and bias of the last layer | (10,768), (10) |

   The raw data is just 32-bit floats (little-endian) in a row, so `numpy.fromfile` can read it.
2. **Find the positions.** In each update's `data/7` (the last layer's bias gradient, 10 values), the smallest entry (the only negative one) is the position. Across the 10 updates, each of 0–9 appeared exactly once.
3. **Recover the images.** For each update:
   - Start the image `x` (1×1×32×32) from random values, or from gray (0.5) plus a little noise.
   - Compute the loss with `x` and the chosen position, and get the gradients of all parameters.
   - The value to minimize is the sum of squared differences from the sent gradients.
   - Update `x` with L-BFGS (a fast-converging optimizer that also uses curvature).
   - Compute in double precision (64-bit floats). In single precision, it tends to stall once the difference gets small.
   - Try up to 6 different starting images, and stop once the difference drops below `1e-9`. If it never does, take the one with the smallest difference.
4. **Check the results.** For all 10 images the difference was at most `1.5e-7`. The recovered pixel values stayed roughly within 0–1 (the same range as the original image). This is a sign of a good recovery.
5. **Line them up.** Place the 32×32 patches side by side in order of position 0–9. This gives one 320×32 image, and the text can be read.
6. **Read it.** `gr4d13nts_n3v3r_f0rg3t`. I zoomed in to check confusing characters.
   - The 5th character is the digit `1` (same height top to bottom, with a horizontal bar at the bottom; not a lowercase l).
   - The `0` in `f0rg3t` has a dot inside, so it is a zero.

## Key parts of the script and the result

Scripts:

- `dlg.py` … finds the positions, recovers the images, and saves them to `recon.npz`
- `stitch.py` … lines them up in position order and saves `row.png`

The key part of `dlg.py`:

```python
G=load(n); lab=int(torch.argmin(G[7]))        # the only negative entry of the bias gradient = position
...
opt=torch.optim.LBFGS([x],lr=1,max_iter=20,history_size=100,line_search_fn='strong_wolfe')
def closure():
    opt.zero_grad()
    loss=F.cross_entropy(fwdp(x),torch.tensor([lab]))
    g=torch.autograd.grad(loss,Wp,create_graph=True)      # compute the gradient in a form that can be differentiated again
    d=sum(((a-b)**2).sum() for a,b in zip(g,G))           # difference from the sent gradient
    d.backward(); return d
```

Result (`dlg.py 6`; about 1 minute, CPU only):

```
1027c4d1 label 5 loss 2.183447601593504e-08 range -0.0010340945403238845 1.0020884908478205
1e2feb89 label 7 loss 1.4175679012389166e-08 range -0.00010062281381856262 1.0010061468906586
2265b1f5 label 0 loss 2.508290024093242e-08 range -9.283297340502048e-05 1.0024558987645356
414c343c label 6 loss 2.7094585874701304e-08 range -0.0034654666249959807 1.0018719648018037
7ed4d57b label 8 loss 2.045546375234699e-08 range -0.0006595028235362723 1.0018149590007035
91b7584a label 1 loss 2.6664576238008537e-08 range -0.000506507834253266 1.0028021012472845
c2ce6f44 label 9 loss 1.8870335289460216e-08 range -0.00013866507621275388 1.0013487338498457
c386bbc4 label 4 loss 1.5240265240548772e-07 range -0.003716226782347236 1.0173368171718657
cd613e30 label 3 loss 2.0178768056972846e-08 range -0.0005501559056104995 1.001509242037383
d8f16adf label 2 loss 1.413345927722932e-08 range -0.00016504997632757002 1.0007719738263772
```

The image of the 10 recovered patches side by side in position order (320×32) was saved as `row.png`, scaled up 4x, and I read the text from it.

## Pitfalls and takeaways

- For the layout, I made both a single row of 10 and 2 rows of 5, and compared them. Both read the same characters in the same order. A single row of 10 gives one line of text.
- The file names are random, so you cannot tell from the name which update is which position. It is decided only by the signs of the last layer's bias gradient. This is the answer to the second question in BRIEF (what cross-entropy does to the last layer).
- The gradient of the last layer's weights is "(probability − target) × output of the previous layer", so dividing gives the previous layer's output (768 values) directly. I also considered tracing the convolutions backward from there, but before the 2nd layer there are not enough equations. The gradient-matching search took fewer steps.
- Because I computed in double precision and tried several starting images, all 10 images converged this time. If a patch stalls with a large difference, the first thing to try is more starting seeds.
- `.pt` files contain pickle. For files of unknown origin, do not `torch.load` them; reading only the raw numbers is safe. You can check the shapes from the `pickletools` output.
- "We did not share images, only gradients" is no protection when each gradient is computed on a single image.
