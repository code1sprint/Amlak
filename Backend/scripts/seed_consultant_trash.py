#!/usr/bin/env python3
"""Seed trash items deleted by consultants (personal trash + admin deletion-log)."""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:8080/api/v1"
ADMIN_EMAIL = "farshad.mokamel@paliz.ir"
ADMIN_PASSWORD = "123456"
CONSULTANT_PASSWORD = "Demo1234!"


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


def login(email: str, password: str) -> tuple[str, dict]:
    code, res = req("POST", "/auth/login", body={"email": email, "password": password})
    res = must(code, res, f"login {email}")
    return res["accessToken"], res["user"]


def titles_in(path: str, token: str) -> set[str]:
    code, res = req("GET", f"{path}?limit=100", token)
    res = must(code, res, path)
    return {item.get("title") for item in res.get("data", []) if item.get("title")}


def enable_consultant_delete(admin_token: str) -> None:
    for module in ("PROPERTIES", "DEALS"):
        must(
            *req(
                "PATCH",
                "/permissions",
                admin_token,
                {
                    "role": "CONSULTANT",
                    "module": module,
                    "action": "DELETE",
                    "enabled": True,
                },
            ),
            f"enable DELETE {module}",
        )
        print(f"enabled CONSULTANT DELETE on {module}")


def find_customer_by_mobile(token: str, mobile: str):
    code, res = req("GET", f"/customers?search={mobile}&limit=20", token)
    res = must(code, res, "customers search")
    return next((c for c in res.get("data", []) if c.get("mobile") == mobile), None)


def ensure_customer(token: str, body: dict) -> dict:
    existing = find_customer_by_mobile(token, body["mobile"])
    if existing:
        return existing
    code, res = req("POST", "/customers", token, body)
    if code in (200, 201):
        return res
    if code == 409:
        existing = find_customer_by_mobile(token, body["mobile"])
        if existing:
            return existing
    raise SystemExit(f"create customer {body['name']} -> {code}: {res}")


def soft_delete(token: str, entity: str, item_id: str, title: str) -> None:
    code, res = req("DELETE", f"/{entity}/{item_id}", token)
    if code in (200, 204):
        print(f"  trashed {entity}: {title}")
        return
    if code == 404:
        print(f"  skip {entity}: not found — {title}")
        return
    raise SystemExit(f"DELETE {entity}/{item_id} -> {code}: {res}")


def property_body(title: str, owner: dict, consultant_id: str, deal_type: str, district: str, coords: dict) -> dict:
    body = {
        "title": title,
        "province": "تهران",
        "city": "تهران",
        "district": district,
        "street": "خیابان اصلی",
        "alley": "کوچه ۱",
        "plaque": "۱۰",
        "unitNumber": "۲",
        "buildingFloors": 5,
        "unitsPerFloor": "۲",
        "buildingAge": "1399",
        "fullAddress": f"تهران، {district}",
        "usageType": "RESIDENTIAL",
        "dealType": deal_type,
        "ownerCustomerId": owner["id"],
        "ownerName": owner["name"],
        "ownerMobile": owner["mobile"],
        "consultantId": consultant_id,
        "status": "AVAILABLE",
        "area": 85,
        "propertyType": "APARTMENT",
        "rooms": 2,
        "floor": 3,
        "parking": True,
        "elevator": True,
        "warehouse": False,
        "priceNotes": "SEED consultant trash",
        "paymentCash": True,
        "architectureStyle": "MODERN",
        "parkingType": "ONE",
        "facadeMaterial": "STONE",
        "flooringType": "CERAMIC",
        "cabinetType": "MDF",
        "guardName": "نگهبان",
        "guardPhone": "09121234567",
        "propertyCondition": "GOOD",
        "unitPosition": "SOUTH",
        "deedStatuses": ["SINGLE_SHEET"],
        "deliveryStatus": "IMMEDIATE",
        "amenities": ["آسانسور", "پارکینگ"],
        "introductionMethod": "PHONE",
        "fileOwnership": "CONSULTANT",
        "publicNotes": "SEED-CONSULTANT-TRASH",
        "images": ["https://placehold.co/800x600/png?text=CONSULTANT-TRASH"],
        "coordinates": coords,
    }
    if deal_type == "SALE":
        body["price"] = 7500000000
        body["pricePerMeter"] = int(body["price"] / body["area"])
    else:
        body["price"] = 0
        body["mortgage"] = 1500000000
        body["rent"] = 22000000
    return body


SCENARIOS = [
    {
        "email": "araz.gholivand@paliz.ir",
        "trash_customer": {
            "name": "حذف‌شده توسط آراز",
            "mobile": "09123001901",
            "nationalCode": "0012346901",
            "roles": ["BUYER"],
            "tags": ["سطل‌زباله", "مشاور"],
            "notes": "SEED-CONSULTANT-TRASH مشتری آراز",
        },
        "owner": {
            "name": "مالک فایل آراز",
            "mobile": "09123001911",
            "nationalCode": "0012346911",
            "roles": ["SELLER"],
        },
        "property_title": "SEED-CONSULTANT فایل حذف‌شده آراز (سعادت‌آباد)",
        "deal_title": "SEED-CONSULTANT پیش‌نویس حذف‌شده آراز",
        "deal_code": "D-9101",
        "deal_type": "SALE",
        "district": "سعادت‌آباد",
        "coords": {"lat": 35.7811, "lng": 51.3760},
    },
    {
        "email": "ainaz.ghiaei@paliz.ir",
        "trash_customer": {
            "name": "حذف‌شده توسط آیناز",
            "mobile": "09123001902",
            "nationalCode": "0012346902",
            "roles": ["TENANT"],
            "tags": ["سطل‌زباله", "مشاور"],
            "notes": "SEED-CONSULTANT-TRASH مشتری آیناز",
        },
        "owner": {
            "name": "مالک فایل آیناز",
            "mobile": "09123001912",
            "nationalCode": "0012346912",
            "roles": ["LANDLORD"],
        },
        "property_title": "SEED-CONSULTANT فایل حذف‌شده آیناز (الهیه)",
        "deal_title": "SEED-CONSULTANT پیش‌نویس حذف‌شده آیناز",
        "deal_code": "D-9102",
        "deal_type": "RENT",
        "district": "الهیه",
        "coords": {"lat": 35.7975, "lng": 51.4245},
    },
    {
        "email": "afshin.nakhjari@paliz.ir",
        "trash_customer": {
            "name": "حذف‌شده توسط افشین",
            "mobile": "09123001903",
            "nationalCode": "0012346903",
            "roles": ["SELLER"],
            "tags": ["سطل‌زباله", "مشاور"],
            "notes": "SEED-CONSULTANT-TRASH مشتری افشین",
        },
        "owner": {
            "name": "مالک فایل افشین",
            "mobile": "09123001913",
            "nationalCode": "0012346913",
            "roles": ["SELLER"],
        },
        "property_title": "SEED-CONSULTANT فایل حذف‌شده افشین (فرمانیه)",
        "deal_title": "SEED-CONSULTANT پیش‌نویس حذف‌شده افشین",
        "deal_code": "D-9103",
        "deal_type": "SALE",
        "district": "فرمانیه",
        "coords": {"lat": 35.8020, "lng": 51.4400},
    },
]


def main():
    admin_token, admin = login(ADMIN_EMAIL, ADMIN_PASSWORD)
    print("Logged in as", admin["name"])
    enable_consultant_delete(admin_token)

    users = must(*req("GET", "/users?limit=100", admin_token), "users")["data"]
    by_email = {u["email"].lower(): u for u in users}

    for sc in SCENARIOS:
        email = sc["email"]
        user = by_email.get(email)
        if not user:
            raise SystemExit(f"missing consultant user {email}")

        ctok, cu = login(email, CONSULTANT_PASSWORD)
        print(f"\n== {cu['name']} ==")
        already = titles_in("/trash", ctok) | titles_in("/admin/deletion-log", admin_token)

        tc = dict(sc["trash_customer"])
        tc["assignedConsultantId"] = user["id"]
        tc.setdefault("phone", "02122001900")
        if tc["name"] not in already:
            customer = ensure_customer(ctok, tc)
            soft_delete(ctok, "customers", customer["id"], tc["name"])
        else:
            print(f"  skip customer: {tc['name']}")

        owner_body = dict(sc["owner"])
        owner_body["assignedConsultantId"] = user["id"]
        owner_body.setdefault("phone", "02122001900")
        owner_body.setdefault("tags", ["SEED"])
        owner_body.setdefault("notes", "SEED مالک فایل trash مشاور")
        owner = ensure_customer(ctok, owner_body)
        print(f"  owner ready: {owner['name']}")

        ptitle = sc["property_title"]
        q = urllib.parse.quote(ptitle)
        listing = must(*req("GET", f"/properties?search={q}&limit=20", ctok), "properties search")
        prop_row = next((p for p in listing.get("data", []) if p.get("title") == ptitle), None)
        if ptitle not in already:
            if not prop_row:
                body = property_body(
                    ptitle, owner, user["id"], sc["deal_type"], sc["district"], sc["coords"]
                )
                prop_row = must(*req("POST", "/properties", ctok, body), f"create property {ptitle}")
                print(f"  created property {prop_row.get('code')}")
        else:
            print(f"  skip property: {ptitle}")

        dtitle = sc["deal_title"]
        if dtitle not in already:
            deals = must(*req("GET", "/deals?limit=100", ctok), "deals list")
            deal_row = next((d for d in deals.get("data", []) if d.get("title") == dtitle), None)
            if not deal_row:
                if not prop_row:
                    raise SystemExit(f"missing property for deal {dtitle}")
                party_role = "BUYER" if sc["deal_type"] == "SALE" else "TENANT"
                deal_row = must(
                    *req(
                        "POST",
                        "/deals",
                        ctok,
                        {
                            "type": sc["deal_type"],
                            "status": "OPEN",
                            "code": sc["deal_code"],
                            "title": dtitle,
                            "propertyId": prop_row["id"],
                            "primaryConsultantId": user["id"],
                            "parties": [
                                {"customerId": owner["id"], "role": party_role, "isPrimary": True}
                            ],
                            "notes": f"SEED-CONSULTANT-TRASH {email}",
                        },
                    ),
                    f"create deal {dtitle}",
                )
                print(f"  created deal {deal_row.get('code')}")
            soft_delete(ctok, "deals", deal_row["id"], dtitle)
        else:
            print(f"  skip deal: {dtitle}")

        if ptitle not in already and prop_row:
            soft_delete(ctok, "properties", prop_row["id"], ptitle)

        trash = must(*req("GET", "/trash?limit=50", ctok), "consultant trash")
        print(f"  trash count={trash.get('total', len(trash.get('data', [])))}")
        for t in trash.get("data", []):
            print(f"    {t.get('entityType')} | {t.get('code') or '-'} | {t.get('title')}")

    print("\n===== ADMIN DELETION LOG =====")
    log = must(*req("GET", "/admin/deletion-log?limit=100", admin_token), "deletion-log")
    print(f"total={log.get('total')}")
    for t in log.get("data", []):
        print(
            f"  {t.get('entityType')} | {t.get('code') or '-'} | {t.get('title')} "
            f"| by {t.get('deletedByName')} ({t.get('deletedByRole')})"
        )

    print("\n===== ADMIN OWN TRASH =====")
    trash = must(*req("GET", "/trash?limit=100", admin_token), "admin trash")
    print(f"total={trash.get('total')}")
    for t in trash.get("data", []):
        print(
            f"  {t.get('entityType')} | {t.get('code') or '-'} | {t.get('title')} "
            f"| by {t.get('deletedByName')} ({t.get('deletedByRole')})"
        )
    print("\nDONE")


if __name__ == "__main__":
    main()
