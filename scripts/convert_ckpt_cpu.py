import torch
from pathlib import Path

for p in sorted(Path("models/patchcore").glob("*.ckpt")):
    ckpt = torch.load(p, map_location="cpu", weights_only=False)
    torch.save(ckpt, p)
    print("converti :", p.name)
