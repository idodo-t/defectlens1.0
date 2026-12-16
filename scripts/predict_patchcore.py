import sys

from anomalib.data import PredictDataset
from anomalib.engine import Engine
from anomalib.models import Patchcore

category, image = sys.argv[1], sys.argv[2]
engine = Engine(default_root_dir="tmp_predict")
preds = engine.predict(
    model=Patchcore(),
    dataset=PredictDataset(path=image),
    ckpt_path=f"models/patchcore/{category}.ckpt",
)
for p in preds:
    try:
        print("score:", p.pred_score, "| label:", p.pred_label,
              "| carte:", tuple(p.anomaly_map.shape))
    except AttributeError:
        print([a for a in dir(p) if not a.startswith("_")])
