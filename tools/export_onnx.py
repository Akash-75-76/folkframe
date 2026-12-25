"""Turn the pre-trained AdaIN encoder and decoder into two small ONNX files for the browser."""
import sys, pathlib
import numpy as np, onnx, torch, torch.nn as nn, onnxruntime as ort
from onnx import TensorProto, helper, numpy_helper

ref, weights, out = map(pathlib.Path, sys.argv[1:4])
sys.path.insert(0, str(ref))
import net  # model layers from naoto0804/pytorch-AdaIN (MIT)

vgg, decoder = net.vgg, net.decoder
vgg.load_state_dict(torch.load(weights / "vgg_normalised.pth", weights_only=False))
decoder.load_state_dict(torch.load(weights / "decoder.pth", weights_only=False))
encoder = nn.Sequential(*list(vgg.children())[:31]).eval()  # stops at relu4_1
decoder.eval()

def halve(path):
    """Store weights as 16-bit and cast them back when the model loads: half the download."""
    m = onnx.load(path)
    keep, casts = [], []
    for t in m.graph.initializer:
        a = numpy_helper.to_array(t)
        if a.dtype == np.float32 and a.size > 64:
            keep.append(numpy_helper.from_array(a.astype(np.float16), t.name + "_f16"))
            casts.append(helper.make_node("Cast", [t.name + "_f16"], [t.name], to=TensorProto.FLOAT))
        else:
            keep.append(t)
    del m.graph.initializer[:]
    m.graph.initializer.extend(keep)
    nodes = casts + list(m.graph.node)
    del m.graph.node[:]
    m.graph.node.extend(nodes)
    onnx.checker.check_model(m)
    onnx.save(m, path)

def export(model, sample, name, scale):
    path = out / f"{name}.onnx"
    torch.onnx.export(model, sample, str(path), input_names=["input"], output_names=["output"],
                      dynamic_axes={"input": {2: "h", 3: "w"}, "output": {2: "h2", 3: "w2"}},
                      opset_version=17, dynamo=False)
    halve(path)
    s = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    for h, w in [(32, 32), (48, 40)]:
        x = torch.rand(1, sample.shape[1], h * scale, w * scale)
        with torch.no_grad():
            want = model(x).numpy()
        got = s.run(None, {"input": x.numpy()})[0]
        print(name, x.shape[2:], got.shape, "largest difference", float(np.abs(got - want).max()), "typical value", float(np.abs(want).mean()))
    print(path, round(path.stat().st_size / 1e6, 1), "MB")

export(encoder, torch.rand(1, 3, 256, 256), "encoder", 8)
export(decoder, torch.rand(1, 512, 32, 32), "decoder", 1)
