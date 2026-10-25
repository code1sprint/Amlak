#!/usr/bin/env python3
"""Create one random lead per mock customer (mobiles 09123001001–015).

preferredAreas are Ardabil neighborhoods. assignedConsultantId follows the
customer ownership rule (same consultant as the customer card).
"""
from __future__ import annotations

import json
import random
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080/api/v1"
ADMIN_PASSWORD = "123456"

# Well-known neighborhoods in Ardabil city
ARDABIL_AREAS = [
    "شهرک آزادی",
    "شهرک رضوان",
    "شهرک کارشناسان",
    "شهرک آزادگان",
    "شهرک نفت",
    "شهرک مخابرات",
    "شهرک ولیعصر",
    "شهرک بهشتی",
    "شهرک گلستان",
    "شهرک کوثر",
    "شهرک اندیشه",
    "شهرک نیایش",
    "ملایوسف",
    "سلمان‌آباد",
    "حسین‌آباد",
    "پیرمادر",
    "عالی‌قاپو",
    "شهیدگاه",
    "خیابان امام",
    "میدان شریعتی",
]

INTENTS = ["BUY", "RENT"]
STAGES = ["NEW", "CONTACTED", "INTERESTED", "NEGOTIATION", "LOST"]
SOURCES = [
    "دیوار",
    "تماس تلفنی مستقیم",
    "مراجعه حضوری به دفتر",
    "معرفی مشتریان و همکاران",
    "وب‌سایت",
]
# Inventory from seed_properties_ardabil is ~99% APARTMENT; bias types to match
# so «پیشنهاد فایل» is not systematically empty on type rejects.
PROPERTY_TYPES_WEIGHTED = (
    (["APARTMENT"], 18),
    (["APARTMENT", "HOUSE"], 1),
    (["APARTMENT", "VILLA"], 1),
)

SEED_TAG = "SEED-ARDABIL"


def pick_property_types(rng: random.Random) -> list[str]:
    choices, weights = zip(*PROPERTY_TYPES_WEIGHTED)
    return list(rng.choices(choices, weights=weights, k=1)[0])


def req(method: str, path: str, token: str | None = None, body=None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            j = json.loads(raw)
        except Exception:
            j = {"message": raw}
        return e.code, j


def must(code, res, label):
    if code not in (200, 201, 204):
        raise SystemExit(f"{label} -> {code}: {res}")
    return res


def fnum(n: float) -> float:
    return float(n)


def build_lead(customer: dict, rng: random.Random) -> dict:
    intent = rng.choice(INTENTS)
    stage = rng.choice(STAGES)
    source = rng.choice(SOURCES)
    ptypes = pick_property_types(rng)
    areas = rng.sample(ARDABIL_AREAS, k=rng.randint(1, 3))
    # Calibrate size bands toward typical Ardabil apartment stock (70–150m, ≤3br).
    area_min = rng.choice([60, 70, 80, 90, 100])
    area_max = area_min + rng.choice([30, 40, 50, 60])
    # Cap at 3: Ardabil seed SALE stock rarely has 4BR inside typical areaMax bands,
    # which made «پیشنهاد فایل» empty while the properties list still looked full.
    rooms = rng.choice([1, 2, 3])

    body: dict = {
        "customerId": customer["id"],
        "intent": intent,
        "stage": stage,
        "source": source,
        "propertyTypes": ptypes,
        "preferredAreas": areas,
        "areaMin": fnum(area_min),
        "areaMax": fnum(area_max),
        "roomsMin": rooms,
        "assignedConsultantId": customer["assignedConsultantId"],
        "notes": f"{SEED_TAG} ترجیح مناطق اردبیل: {'، '.join(areas)}.",
    }

    if intent == "BUY":
        # Realistic Ardabil-scale budgets (تومان). Never use tiny typo-scale values.
        lo = rng.choice([2_000_000_000, 3_000_000_000, 4_000_000_000, 5_000_000_000])
        hi = lo + rng.choice([1_500_000_000, 2_500_000_000, 4_000_000_000, 6_000_000_000])
        body["budgetMin"] = fnum(lo)
        body["budgetMax"] = fnum(hi)
    else:
        body["mortgageMax"] = fnum(rng.choice([500_000_000, 800_000_000, 1_200_000_000, 1_800_000_000]))
        body["rentMax"] = fnum(rng.choice([8_000_000, 12_000_000, 18_000_000, 25_000_000, 35_000_000]))

    return body


def main():
    rng = random.Random(42)  # reproducible randomness

    code, login = req("POST", "/auth/login", body={
        "email": "farshad.mokamel@paliz.ir",
        "password": ADMIN_PASSWORD,
    })
    login = must(code, login, "login")
    token = login["accessToken"]
    print("Logged in as", login["user"]["name"])

    def post(path, body):
        return must(*req("POST", path, token, body), f"POST {path}")

    def get(path):
        return must(*req("GET", path, token), f"GET {path}")

    # Collect the 15 mock customers by mobile prefix
    customers = []
    page = 1
    while page <= 5:
        res = get(f"/customers?search=09123001&limit=50&page={page}")
        batch = res.get("data") or []
        if not batch:
            break
        for c in batch:
            mobile = c.get("mobile") or ""
            if mobile.startswith("09123001") and len(mobile) == 11:
                customers.append(c)
        if not res.get("pagination", {}).get("hasNextPage"):
            break
        page += 1

    # Deduplicate + sort
    by_id = {c["id"]: c for c in customers}
    customers = sorted(by_id.values(), key=lambda c: c.get("mobile") or "")
    if len(customers) < 15:
        print(f"warning: expected 15 customers, found {len(customers)}")

    def put(path, body):
        return must(*req("PUT", path, token, body), f"PUT {path}")

    created = reused = updated = 0
    for c in customers:
        body = build_lead(c, rng)
        existing = get(f"/leads?customerId={c['id']}&limit=50")
        found = next(
            (r for r in (existing.get("data") or []) if SEED_TAG in (r.get("notes") or "")),
            None,
        )
        if found:
            # Re-align criteria so re-runs fix type lottery / roomsMin=4 drift.
            # Keep existing intent/stage; money fields must match that intent.
            intent = found.get("intent") or "BUY"
            if intent == "BUY":
                lo = rng.choice([2_000_000_000, 3_000_000_000, 4_000_000_000, 5_000_000_000])
                hi = lo + rng.choice([1_500_000_000, 2_500_000_000, 4_000_000_000, 6_000_000_000])
                money_patch = {"budgetMin": fnum(lo), "budgetMax": fnum(hi)}
            else:
                money_patch = {
                    "mortgageMax": fnum(
                        rng.choice([500_000_000, 800_000_000, 1_200_000_000, 1_800_000_000])
                    ),
                    "rentMax": fnum(
                        rng.choice([8_000_000, 12_000_000, 18_000_000, 25_000_000, 35_000_000])
                    ),
                }
            patch = {
                "propertyTypes": body["propertyTypes"],
                "preferredAreas": body["preferredAreas"],
                "areaMin": body["areaMin"],
                "areaMax": body["areaMax"],
                "roomsMin": body["roomsMin"],
                "notes": body["notes"],
                **money_patch,
            }
            put(f"/leads/{found['id']}", patch)
            updated += 1
            print(
                f"update {c['name']} intent={found['intent']} stage={found['stage']} "
                f"types={patch['propertyTypes']} areas={patch['preferredAreas']} "
                f"roomsMin={patch['roomsMin']}"
            )
            reused += 1
            continue
        lead = post("/leads", body)
        created += 1
        print(
            f"created {c['name']} intent={lead['intent']} stage={lead['stage']} "
            f"types={lead.get('propertyTypes')} areas={lead.get('preferredAreas')} "
            f"consultant={lead.get('assignedConsultantId')}"
        )

    print(
        f"\nDone: {created} created, {updated} updated, "
        f"{reused} existing (customers={len(customers)})."
    )


if __name__ == "__main__":
    main()
