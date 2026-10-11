#!/usr/bin/env python3
"""Create 150 property files in Ardabil for the 15 mock customers (10 each).

Ownership: ownerCustomerId = customer, consultantId = customer.assignedConsultantId.
Idempotent: skips titles already present (matched by publicNotes + title).
"""
from __future__ import annotations

import json
import random
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:8080/api/v1"
ADMIN_PASSWORD = "123456"
TOTAL = 150
PER_CUSTOMER = 10
# Marker only in publicNotes for idempotent re-runs (not shown as title prefix).
SEED_NOTE_MARKER = "فایل آزمایشی در اردبیل"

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

# Ardabil city center + small jitter per file
ARDABIL_LAT, ARDABIL_LNG = 38.2516, 48.2972

TYPE_LABELS = {
    "APARTMENT": "آپارتمان",
    "VILLA": "ویلا",
    "OFFICE": "دفتر",
}


def req(method: str, path: str, token: str | None = None, body=None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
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


def build_property(customer: dict, index: int, rng: random.Random) -> dict:
    """Build one APARTMENT SALE/RENT listing that passes backend validation."""
    deal = rng.choices(["SALE", "RENT"], weights=[7, 3], k=1)[0]
    district = rng.choice(ARDABIL_AREAS)
    area = rng.choice([70, 80, 90, 100, 110, 120, 135, 150, 160, 180])
    rooms = 1 if area < 80 else 2 if area < 120 else 3 if area < 160 else 4
    floor = rng.randint(1, 8)
    building_floors = max(floor + rng.randint(0, 4), floor)
    age = str(rng.choice([1388, 1392, 1395, 1398, 1400, 1401, 1402, 1403]))
    street_n = rng.randint(1, 40)
    alley_n = rng.randint(1, 20)
    plaque = str(rng.randint(1, 120))
    unit = str(rng.randint(1, 16))
    elev = rng.random() > 0.25
    parking = rng.random() > 0.2
    warehouse = rng.random() > 0.4

    title = f"آپارتمان {area}م {district}"
    full_address = f"اردبیل، {district}، خیابان {street_n}، کوچه {alley_n}، پلاک {plaque}، واحد {unit}"
    lat = ARDABIL_LAT + rng.uniform(-0.03, 0.03)
    lng = ARDABIL_LNG + rng.uniform(-0.03, 0.03)

    body: dict = {
        "title": title,
        "province": "اردبیل",
        "city": "اردبیل",
        "district": district,
        "street": f"خیابان {street_n}",
        "alley": f"کوچه {alley_n}",
        "plaque": plaque,
        "unitNumber": unit,
        "buildingFloors": building_floors,
        "unitsPerFloor": str(rng.choice([1, 2, 3, 4])),
        "buildingAge": age,
        "fullAddress": full_address,
        "address": full_address,
        "usageType": "RESIDENTIAL",
        "dealType": deal,
        "propertyType": "APARTMENT",
        "area": float(area),
        "rooms": rooms,
        "masterRooms": 1 if rooms >= 2 and rng.random() > 0.5 else 0,
        "floor": floor,
        "parking": parking,
        "elevator": elev,
        "elevatorType": "AUTOMATIC" if elev else "",
        "warehouse": warehouse,
        "ownerCustomerId": customer["id"],
        "ownerName": customer["name"],
        "ownerMobile": customer["mobile"],
        "consultantId": customer["assignedConsultantId"],
        "status": "AVAILABLE",
        "paymentCash": True,
        "paymentInstallment": rng.random() > 0.6,
        "paymentBarter": False,
        "priceNotes": "قیمت توافقی پس از بازدید — داده آزمایشی اردبیل",
        "architectureStyle": rng.choice(["MODERN", "CLASSIC", "MINIMAL"]),
        "parkingType": "ONE" if parking else "NONE",
        "facadeMaterial": rng.choice(["STONE", "BRICK", "CEMENT"]),
        "flooringType": rng.choice(["CERAMIC", "PARQUET", "LAMINATE"]),
        "cabinetType": rng.choice(["MDF", "HIGH_GLOSS", "WOOD"]),
        "propertyCondition": rng.choice(["EXCELLENT", "GOOD", "AVERAGE"]),
        "unitPosition": rng.choice(["SOUTH", "NORTH", "EAST", "WEST", "CORNER"]),
        "deedStatuses": ["SINGLE_SHEET"],
        "deliveryStatus": rng.choice(["IMMEDIATE", "WITHIN_1_MONTH", "WITHIN_3_MONTHS"]),
        "amenities": rng.sample(
            ["آسانسور", "پارکینگ", "انباری", "بالکن", "آیفون تصویری", "نگهبانی", "سالن اجتماعات"],
            k=rng.randint(2, 4),
        ),
        "introductionMethod": rng.choice(["PHONE", "OWNER_WALK_IN", "REFERRAL", "ONLINE"]),
        "fileOwnership": "AGENCY",
        "publicNotes": f"{SEED_NOTE_MARKER} — مالک {customer['name']}",
        "description": f"آپارتمان {area} متری در {district} اردبیل؛ {rooms} خواب.",
        "images": [f"https://placehold.co/800x600/png?text=ARD-{index:03d}"],
        "coordinates": {"lat": round(lat, 6), "lng": round(lng, 6)},
        "guardName": "نگهبان",
        "guardPhone": "09141234567",
    }

    if deal == "SALE":
        # Ardabil-scale prices (تومان)
        ppm = rng.choice([25_000_000, 30_000_000, 35_000_000, 40_000_000, 45_000_000, 50_000_000])
        price = ppm * area
        body["price"] = float(price)
        body["pricePerMeter"] = float(ppm)
        body["priceNegotiable"] = False
    else:
        body["price"] = 0
        body["pricePerMeter"] = 0
        body["priceNegotiable"] = True  # avoid sale price requirements; rent path uses rent fields
        # Wait - if priceNegotiable True, sale price not required. For RENT, validateRentFields applies.
        # But payment methods still required - already set.
        # For RENT, the else branch in validateCreateRequired is `else if !req.PriceNegotiable`
        # so with priceNegotiable True we skip price/pricePerMeter. Good.
        # Actually looking again: for RENT it goes into `if req.DealType == DealRent` first,
        # so rent fields are validated; priceNegotiable doesn't matter for rent path's price check.
        body["rentContractType"] = rng.choice(["MORTGAGE_AND_RENT", "MORTGAGE_ONLY", "RENT_ONLY"])
        body["vacancyStatus"] = rng.choice(["VACANT", "TENANTED"])
        body["leaseDuration"] = rng.choice(["SIX_MONTHS", "ONE_YEAR", "TWO_YEARS", "NEGOTIABLE"])
        body["furnishing"] = rng.choice(["EMPTY", "SEMI", "FULL"])
        body["rentPaymentDue"] = "MONTH_START"
        body["petsAllowed"] = rng.choice(["ALLOWED", "NOT_ALLOWED"])
        body["utilitiesPayer"] = rng.choice(["TENANT", "LANDLORD", "SHARED"])
        body["monthlyCharge"] = float(rng.choice([0, 500_000, 1_000_000, 1_500_000]))

        if body["rentContractType"] == "MORTGAGE_ONLY":
            body["mortgage"] = float(rng.choice([400_000_000, 600_000_000, 800_000_000, 1_200_000_000]))
            body["rent"] = 0
            body.pop("rentPaymentDue", None)
        elif body["rentContractType"] == "RENT_ONLY":
            body["mortgage"] = 0
            body["rent"] = float(rng.choice([8_000_000, 12_000_000, 18_000_000, 25_000_000]))
        else:
            body["mortgage"] = float(rng.choice([300_000_000, 500_000_000, 700_000_000, 1_000_000_000]))
            body["rent"] = float(rng.choice([5_000_000, 8_000_000, 12_000_000, 15_000_000]))

        # RENT still needs payment method + priceNotes (already set).
        # priceNegotiable True avoids requiring sale price if somehow not in rent branch.

    return body


def fetch_mock_customers(get) -> list[dict]:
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
    by_id = {c["id"]: c for c in customers}
    return sorted(by_id.values(), key=lambda c: c.get("mobile") or "")


def main():
    rng = random.Random(42)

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

    customers = fetch_mock_customers(get)
    if len(customers) != 15:
        raise SystemExit(f"expected 15 mock customers, found {len(customers)}")

    # Count existing Ardabil demo files (by note marker) for idempotent top-up
    existing = 0
    page = 1
    while page <= 20:
        res = get(f"/properties?search={urllib.parse.quote(SEED_NOTE_MARKER)}&limit=100&page={page}")
        batch = res.get("data") or []
        if not batch:
            break
        existing += sum(1 for p in batch if SEED_NOTE_MARKER in (p.get("publicNotes") or ""))
        pag = res.get("pagination") or {}
        if not pag.get("hasNextPage"):
            break
        page += 1

    created = reused = failed = 0
    # Round-robin: 10 files per customer → 150
    plan: list[tuple[dict, int]] = []
    n = 1
    for c in customers:
        for _ in range(PER_CUSTOMER):
            plan.append((c, n))
            n += 1
    assert len(plan) == TOTAL

    if existing >= TOTAL:
        print(f"already have {existing} Ardabil demo properties (>= {TOTAL}); nothing to create.")
        return

    for customer, index in plan:
        if existing + created >= TOTAL:
            break
        body = build_property(customer, index, rng)
        title = body["title"]
        code, res = req("POST", "/properties", token, body)
        if code not in (200, 201):
            failed += 1
            print(f"FAIL {title} -> {code}: {res}")
            if failed >= 5:
                raise SystemExit("too many failures, aborting")
            continue
        created += 1
        if created <= 5 or created % 25 == 0:
            print(
                f"created {created}/{TOTAL} {res.get('code')} {title} "
                f"owner={customer['name']} deal={body['dealType']}"
            )

    print(f"\nDone: {created} created, existing={existing}, failed={failed} (target {TOTAL}).")


if __name__ == "__main__":
    main()
