from fastapi.testclient import TestClient
from main import app

c = TestClient(app)


def test_plan():
    a = dict(id="a", score=10, time=60, cost=60)
    b = dict(id="b", score=7, time=30, cost=50)
    d = dict(b, id="c", depends="b")

    def run(*tasks):
        return c.post("/plan", json=dict(time=60, budget=100, tasks=tasks)).json()

    assert run(a, b, d)["ids"] == ["b", "c"]
    assert run(a, dict(b, must=True), dict(d, cost=51))["ids"] == ["b"]
    assert run(dict(a, must=True), dict(b, must=True))["status"] == "INFEASIBLE"
    assert run(d, dict(a, time=None))["ids"] == []


def test_capture(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    rows = c.post(
        "/extract",
        data={
            "text": "service my car, passport expires next year and clean AC tomorrow"
        },
    ).json()["items"]
    assert len(rows) == 3 and rows[1]["date"] is None and rows[2]["date"]
    assert c.post("/extract", files={"file": ("x.jpg", b"invalid")}).status_code == 400


def test_ai_requires_login():
    assert c.post("/ask", json={"question": "records"}).status_code == 401
    assert (
        c.post("/extract", data={"cloud": "true", "text": "hello"}).status_code == 401
    )


def test_push_targets():
    from delivery import allowed

    assert allowed("https://fcm.googleapis.com/fcm/send/example")
    assert not allowed("https://fcm.googleapis.com.attacker.example/send")
    assert not allowed("https://localhost/test")


def test_product_label():
    from belonging import read_label

    assert read_label("Washing machine\nBrand: LG\nModel: ABC123") == dict(
        cat="Home", name="Washing Machine", brand="LG", model="ABC123"
    )
    assert read_label("Netflix\nRM 35\nRenews sometime next year") == dict(
        name="Netflix", cat="Subscriptions", price=35
    )
    assert read_label("unrelated text") == {}
