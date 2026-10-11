#!/usr/bin/env python3
"""Seed exactly 15 mock customers via API (no leads/properties/deals).

Ensures demo consultants exist, then creates/reuses customers by mobile.
Each customer gets a real User id in assignedConsultantId (ownership rule).
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080/api/v1"
ADMIN_PASSWORD = "123456"
DEMO_PASSWORD = "Demo1234!"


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


def main():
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

    # Consultants needed for ownership (real User ids)
    users_spec = [
        ("araz", {
            "name": "آراز قلی‌وند",
            "email": "araz.gholivand@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110021",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش",
            "showOnWebsite": True,
        }),
        ("afshin", {
            "name": "افشین نخجری",
            "email": "afshin.nakhjari@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110022",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش",
            "showOnWebsite": True,
        }),
        ("ainaz", {
            "name": "آیناز غیائی مقدم",
            "email": "ainaz.ghiaei@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110023",
            "role": "CONSULTANT",
            "department": "اجاره",
            "jobTitle": "مشاور اجاره",
            "showOnWebsite": True,
        }),
        ("reza", {
            "name": "رضا عبداللهی",
            "email": "reza.abdollahi@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110024",
            "role": "CONSULTANT",
            "department": "اجاره",
            "jobTitle": "مشاور اداری",
            "showOnWebsite": True,
        }),
        ("mohammad", {
            "name": "محمد مکمل",
            "email": "mohammad.mokamel@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110025",
            "role": "CONSULTANT",
            "department": "مشارکت",
            "jobTitle": "مشاور مشارکت",
            "showOnWebsite": True,
        }),
        ("nazanin", {
            "name": "نازنین پرنیان",
            "email": "nazanin.parnian@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110026",
            "role": "CONSULTANT",
            "department": "پیش‌فروش",
            "jobTitle": "مشاور پیش‌فروش",
            "showOnWebsite": True,
        }),
        ("mehran", {
            "name": "مهران عابد",
            "email": "mehran.abed@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110027",
            "role": "CONSULTANT",
            "department": "سرمایه‌گذاری",
            "jobTitle": "مشاور سرمایه‌گذاری",
            "showOnWebsite": True,
        }),
        ("mahyar", {
            "name": "مهیار قلی‌وند",
            "email": "mahyar.gholivand@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110028",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش لوکس",
            "showOnWebsite": True,
        }),
    ]

    users_list = get("/users?limit=100")
    by_email = {u["email"].lower(): u for u in users_list["data"]}
    C = {}
    for key, body in users_spec:
        email = body["email"].lower()
        if email in by_email:
            C[key] = by_email[email]["id"]
            print(f"reuse user {key} {by_email[email]['name']}")
        else:
            created = post("/users", body)
            C[key] = created["id"]
            by_email[email] = created
            print(f"created user {key} {created['name']}")

    # Exactly 15 customers — spread across consultants (ownership rule)
    customers_spec = [
        ("C1", {"name": "علی رضایی", "mobile": "09123001001", "phone": "02122001001", "nationalCode": "0012346001", "roles": ["BUYER"], "assignedConsultantId": C["araz"], "tags": ["فوری", "نقد"], "notes": "به دنبال آپارتمان نوساز در سعادت‌آباد؛ بودجه نقدی."}),
        ("C2", {"name": "مریم کاظمی", "mobile": "09123001002", "phone": "02122001002", "nationalCode": "0012346002", "roles": ["SELLER"], "assignedConsultantId": C["araz"], "tags": ["فروش", "مالک"], "notes": "مالک دو واحد آپارتمانی؛ عجله برای فروش واحد سعادت‌آباد."}),
        ("C3", {"name": "سارا احمدی", "mobile": "09123001003", "phone": "02122001003", "nationalCode": "0012346003", "roles": ["TENANT"], "assignedConsultantId": C["ainaz"], "tags": ["اجاره", "خانواده"], "notes": "مستأجر با دو فرزند؛ ترجیح محله امن و نزدیک مدرسه."}),
        ("C4", {"name": "حسین محمدی", "mobile": "09123001004", "phone": "02122001004", "nationalCode": "0012346004", "roles": ["LANDLORD"], "assignedConsultantId": C["ainaz"], "tags": ["موجر"], "notes": "موجر واحد الهیه؛ اجاره کوتاه‌مدت هم قبول می‌کند."}),
        ("C5", {"name": "رضا کریمی", "mobile": "09123001005", "phone": "02122001005", "nationalCode": "0012346005", "roles": ["BUYER", "SELLER"], "assignedConsultantId": C["afshin"], "tags": ["تعویض‌ملک"], "notes": "می‌خواهد واحد فعلی را بفروشد و آپارتمان بزرگ‌تر بخرد."}),
        ("C6", {"name": "نرگس حسینی", "mobile": "09123001006", "phone": "02122001006", "nationalCode": "0012346006", "roles": ["BUYER"], "assignedConsultantId": C["nazanin"], "tags": ["پیش‌فروش"], "notes": "علاقه‌مند به پیش‌فروش با اقساط سازنده."}),
        ("C7", {"name": "پیمان اکبری", "mobile": "09123001007", "phone": "02122001007", "nationalCode": "0012346007", "roles": ["SELLER"], "assignedConsultantId": C["nazanin"], "tags": ["سازنده", "پیش‌فروش"], "notes": "پروژه پیش‌فروش پونک؛ تحویل ۱۴۰۵."}),
        ("C8", {"name": "فاطمه نوری", "mobile": "09123001008", "phone": "02122001008", "nationalCode": "0012346008", "roles": ["TENANT"], "assignedConsultantId": C["reza"], "tags": ["اداری", "استارتاپ"], "notes": "جستجوی دفتر کار نزدیک مترو ونک."}),
        ("C9", {"name": "امیر جعفری", "mobile": "09123001009", "phone": "02122001009", "nationalCode": "0012346009", "roles": ["LANDLORD"], "assignedConsultantId": C["reza"], "tags": ["موجر", "اداری"], "notes": "مالک چند واحد اداری در ونک."}),
        ("C10", {"name": "مهدی شریفی", "mobile": "09123001010", "phone": "02122001010", "nationalCode": "0012346010", "roles": ["INVESTOR", "BUYER"], "assignedConsultantId": C["mehran"], "tags": ["سرمایه‌گذار"], "notes": "تمرکز روی بازدهی اجاره و رشد قیمت منطقه ۲ و ۵."}),
        ("C11", {"name": "لیلا مرادی", "mobile": "09123001011", "phone": "02122001011", "nationalCode": "0012346011", "roles": ["SELLER"], "assignedConsultantId": C["mahyar"], "tags": ["لوکس", "ویلا"], "notes": "فروش ویلای نیاوران؛ فقط خریدار جدی."}),
        ("C12", {"name": "کامران تقوی", "mobile": "09123001012", "phone": "02122001012", "nationalCode": "0012346012", "roles": ["PARTICIPATION_PARTNER"], "assignedConsultantId": C["mohammad"], "tags": ["مشارکت", "زمین"], "notes": "زمین تهرانپارس برای مشارکت در ساخت."}),
        ("C13", {"name": "زهرا موسوی", "mobile": "09123001013", "phone": "02122001013", "nationalCode": "0012346013", "roles": ["BUYER"], "assignedConsultantId": C["afshin"], "tags": ["قیف", "ریسک"], "notes": "قبلاً چند بازدید کرده؛ بودجه محدود نسبت به انتظار."}),
        ("C14", {"name": "بهرام صادقی", "mobile": "09123001014", "phone": "02122001014", "nationalCode": "0012346014", "roles": ["BUYER", "LANDLORD"], "assignedConsultantId": C["mehran"], "tags": ["چندنقش"], "notes": "هم موجر است هم به‌دنبال خرید آپارتمان نوساز."}),
        ("C15", {"name": "الهام فرهادی", "mobile": "09123001015", "phone": "02122001015", "nationalCode": "0012346015", "roles": ["BUYER"], "assignedConsultantId": C["mahyar"], "tags": ["لوکس"], "notes": "جستجوی آپارتمان لوکس در نیاوران و فرمانیه."}),
    ]

    created_n = reused_n = 0
    for key, body in customers_spec:
        existing = get(f"/customers?search={body['mobile']}&limit=10")
        found = next((r for r in existing["data"] if r.get("mobile") == body["mobile"]), None)
        if found:
            reused_n += 1
            print(f"reuse {key} {found['name']} → consultant={body['assignedConsultantId']}")
        else:
            row = post("/customers", body)
            created_n += 1
            print(f"created {key} {row['name']} → consultant={row.get('assignedConsultantId')}")

    print(f"\nDone: {created_n} created, {reused_n} reused (total target 15).")


if __name__ == "__main__":
    main()
