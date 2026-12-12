"""Install the optional ONNX Model Zoo MobileNetV2 (Apache-2.0)."""

import hashlib
import urllib.request
from pathlib import Path

if __name__ == "__main__":
    url = "https://media.githubusercontent.com/media/onnx/models/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx"
    with urllib.request.urlopen(url, timeout=45) as response:
        data = response.read(15000000)
    if (
        hashlib.sha256(data).hexdigest()
        != "c1c513582d56afceff8516c73804e484c81c6a830712ab6d682253f4a3cd042f"
    ):
        raise ValueError("Unexpected model checksum")
    Path(__file__).with_name("mobilenet.onnx").write_bytes(data)
