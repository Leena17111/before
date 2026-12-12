"""One scheduled pass. Never run in a request handler."""

import hashlib
import os
from urllib.parse import urlsplit
import httpx


def allowed(url):
    try:
        u = urlsplit(url)
        return (
            u.scheme == "https"
            and u.port in (None, 443)
            and not u.username
            and not u.password
            and u.hostname
            in {
                "fcm.googleapis.com",
                "updates.push.services.mozilla.com",
                "web.push.apple.com",
            }
            and "\\" not in url
        )
    except ValueError:
        return False


def deliver():
    from pywebpush import webpush

    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    message = "A responsibility is due. Open Before to review it."
    with httpx.Client(
        base_url=os.environ["SUPABASE_URL"] + "/rest/v1/",
        headers={"apikey": key, "Authorization": "Bearer " + key},
        timeout=15,
    ) as db:
        for n in db.post("rpc/pending_delivery", json={}).raise_for_status().json():
            params = {k: "eq." + n[k] for k in ("owner", "task", "due")}
            if n["email"] and os.getenv("RESEND_API_KEY"):
                token = hashlib.sha256(str(params).encode()).hexdigest()
                result = httpx.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": "Bearer " + os.environ["RESEND_API_KEY"],
                        "Idempotency-Key": token,
                    },
                    json={
                        "from": os.environ["RESEND_FROM"],
                        "to": [n["email"]],
                        "subject": "Before reminder",
                        "text": message,
                    },
                )
                if result.is_success:
                    db.patch(
                        "notifications", params=params, json={"emailed": True}
                    ).raise_for_status()
            sub = n["subscription"]
            if (
                isinstance(sub, dict)
                and isinstance(sub.get("endpoint"), str)
                and allowed(sub["endpoint"])
                and os.getenv("VAPID_PRIVATE_KEY")
            ):
                try:
                    webpush(
                        subscription_info=sub,
                        data=message,
                        vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
                        vapid_claims={"sub": os.environ["VAPID_SUBJECT"]},
                        timeout=10,
                    )
                except Exception:
                    print("Push delivery failed")
                    continue
                db.patch(
                    "notifications", params=params, json={"pushed": True}
                ).raise_for_status()


if __name__ == "__main__":
    deliver()
