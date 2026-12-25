"""Save each built-in style's average and spread once, so the browser does not have to compute them."""
import re, sys, pathlib, numpy as np, onnxruntime as ort
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
enc = ort.InferenceSession(str(root/"public/models/encoder.onnx"))
ids = re.findall(r'id: "([\w-]+)", name: "[^"]+", from', (root/"src/lib/styles.ts").read_text())
blocks = []
for i in ids:
    im = Image.open(root/f"public/styles/{i}.jpg").convert("RGB").resize((512, 512), Image.LANCZOS)
    f = enc.run(None, {"input": (np.asarray(im, np.float32)/255).transpose(2, 0, 1)[None]})[0][0].reshape(512, -1)
    blocks += [f.mean(1), np.sqrt(f.var(1, ddof=1)+1e-5)]
np.concatenate(blocks).astype("<f4").tofile(root/"public/styles/stats.bin")
print(len(ids), "styles saved:", ", ".join(ids))
