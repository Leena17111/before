import re
from datetime import date, datetime
from typing import Literal
from pathlib import Path
from functools import lru_cache
from PIL import ImageOps
from pydantic import BaseModel


class Belonging(BaseModel):
    name: str | None
    cat: (
        Literal[
            "Home",
            "Vehicle",
            "Electronics",
            "Documents",
            "Personal",
            "Purchases",
            "Subscriptions",
            "Travel",
        ]
        | None
    )
    brand: str | None
    model: str | None
    price: float | None
    purchased: date | None
    warranty: date | None
    renewal: date | None


# Zero-based ImageNet classes. Restrict suggestions to supported belongings.
HOME = {
    534: "Dishwasher",
    545: "Electric fan",
    550: "Espresso machine",
    606: "Iron",
    651: "Microwave",
    760: "Refrigerator",
    827: "Stove",
    831: "Sofa",
    846: "Table lamp",
    859: "Toaster",
    882: "Vacuum cleaner",
    891: "Waffle iron",
    892: "Wall clock",
    897: "Washing machine",
}
TECH = {
    487: "Mobile phone",
    508: "Keyboard",
    527: "Desktop computer",
    620: "Laptop",
    632: "Speaker",
    650: "Microphone",
    664: "Monitor",
    673: "Computer mouse",
    742: "Printer",
    759: "Camera",
    851: "Television",
}


@lru_cache(maxsize=1)
def model():
    import onnxruntime as ort

    opt = ort.SessionOptions()
    opt.intra_op_num_threads = 2
    return ort.InferenceSession(
        str(Path(__file__).with_name("mobilenet.onnx")),
        opt,
        providers=["CPUExecutionProvider"],
    )


def classify(im):
    import numpy as np

    if not Path(__file__).with_name("mobilenet.onnx").exists():
        return {}
    net = model()
    image = ImageOps.fit(im.convert("RGB"), (224, 224))
    x = (np.asarray(image) / 255 - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    scores = net.run(
        None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype("float32")}
    )[0].flatten()
    i = int(scores.argmax())
    if 1 / np.exp(scores - scores[i]).sum() < 0.18:
        return {}
    if i in TECH:
        return dict(name=TECH[i], cat="Electronics")
    if i in HOME:
        return dict(name=HOME[i], cat="Home")
    return {}


def read_label(text):
    def get(pattern):
        m = re.search(pattern, text, re.I | re.M)
        return m.group(1).strip() if m else None

    def when(label):
        raw = get(
            r"(?:"
            + label
            + r")[ :\-]*(\d{4}-\d\d-\d\d|\d{1,2}[/ ](?:\d{1,2}|[a-z]+)[/ ]\d{4}|[a-z]+ \d{1,2},? \d{4})"
        )
        if raw:
            for fmt in [
                "%Y-%m-%d",
                "%d/%m/%Y",
                "%d %b %Y",
                "%d %B %Y",
                "%B %d %Y",
                "%b %d %Y",
            ]:
                try:
                    return (
                        datetime.strptime(raw.replace(",", ""), fmt).date().isoformat()
                    )
                except ValueError:
                    pass

    price = get(r"\b(?:RM|MYR)\s*([0-9,]+(?:\.\d{1,2})?)")
    fields = dict(
        price=float(price.replace(",", ""))
        if price and price.replace(",", "").replace(".", "").isdigit()
        else None,
        purchased=when("purchase date|purchased(?: on)?|start date"),
        brand=get(r"^brand[ :]+(.+)$"),
        model=get(r"^model(?: no\.?)?[ :]+(.+)$"),
    )
    service = get(
        r"\b(Netflix|Spotify|YouTube Premium|Disney\+|Apple Music|iCloud\+?|Canva Pro|ChatGPT Plus|Google One|Prime Video|Maxis|Adobe Creative Cloud|HBO Max)"
    )
    if service or re.search(
        r"subscription|next billing|renews|monthly plan|renewal date", text, re.I
    ):
        fields.update(
            cat="Subscriptions",
            name=service or get(r"^(?:service|subscription|provider)[ :]+(.+)$"),
            renewal=when(
                r"renewal date|renews(?: on)?|next (?:billing|payment|charge)(?: date| on)?|billed on"
            ),
        )
    else:
        item = get(
            r"\b(air conditioner|washing machine|rice cooker|air fryer|refrigerator|vacuum cleaner|microwave|water purifier|dishwasher|toaster|electric fan|coffee machine|television|laptop|printer|monitor|tablet|smartphone)\b"
        )
        if item:
            fields.update(
                name=item.title(),
                cat="Electronics"
                if item.lower()
                in [
                    "television",
                    "laptop",
                    "printer",
                    "monitor",
                    "tablet",
                    "smartphone",
                ]
                else "Home",
            )
        fields.update(warranty=when("warranty (?:expiry|expires|until|end date)"))
    return {k: v for k, v in fields.items() if v is not None}
