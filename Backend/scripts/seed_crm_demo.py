#!/usr/bin/env python3
"""Seed realistic CRM demo data via API.

Covers users, customers, leads, properties, deals across pipeline stages,
sample follow-up activities (today / overdue / upcoming), and soft-deleted
items in trash (customer / property / deal).
Idempotent: reuses rows matched by email / mobile / title / notes.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

BASE = "http://127.0.0.1:8080/api/v1"
# Super-admin seed password (existing account).
ADMIN_PASSWORD = "123456"
# New users must satisfy password policy (min 8, upper+lower).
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

    def put(path, body):
        return must(*req("PUT", path, token, body), f"PUT {path}")

    def get(path):
        return must(*req("GET", path, token), f"GET {path}")

    def delete(path):
        return must(*req("DELETE", path, token), f"DELETE {path}")

    def transition(deal_id, to_status, **kw):
        return must(
            *req("POST", f"/deals/{deal_id}/transition", token, {"toStatus": to_status, **kw}),
            f"TRANSITION {to_status}",
        )

    # ---- Users (team + consultants for ownership scenarios) ----
    users_spec = [
        ("manager", {
            "name": "نیما مدیری",
            "email": "nima.manager@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110010",
            "role": "MANAGER",
            "department": "فروش",
            "jobTitle": "مدیر فروش",
            "specialty": "مدیریت تیم و معاملات",
            "showOnWebsite": True,
        }),
        ("assistant", {
            "name": "سحر منشی",
            "email": "sahar.assistant@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110011",
            "role": "ASSISTANT",
            "department": "پشتیبانی",
            "jobTitle": "دستیار اداری",
            "showOnWebsite": False,
        }),
        ("araz", {
            "name": "آراز قلی‌وند",
            "email": "araz.gholivand@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110021",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش",
            "specialty": "آپارتمان منطقه ۲",
            "experience": "۷ سال",
            "languages": ["فارسی", "انگلیسی"],
            "showOnWebsite": True,
            "rating": 4.8,
            "deals": 42,
        }),
        ("afshin", {
            "name": "افشین نخجری",
            "email": "afshin.nakhjari@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110022",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش",
            "specialty": "ویلا و لوکس",
            "experience": "۱۰ سال",
            "showOnWebsite": True,
            "rating": 4.6,
            "deals": 35,
        }),
        ("ainaz", {
            "name": "آیناز غیائی مقدم",
            "email": "ainaz.ghiaei@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110023",
            "role": "CONSULTANT",
            "department": "اجاره",
            "jobTitle": "مشاور اجاره",
            "specialty": "رهن و اجاره مسکونی",
            "experience": "۵ سال",
            "showOnWebsite": True,
            "rating": 4.9,
            "deals": 58,
        }),
        ("reza", {
            "name": "رضا عبداللهی",
            "email": "reza.abdollahi@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110024",
            "role": "CONSULTANT",
            "department": "اجاره",
            "jobTitle": "مشاور اداری",
            "specialty": "دفتر و فضای کار",
            "experience": "۶ سال",
            "showOnWebsite": True,
            "rating": 4.5,
            "deals": 27,
        }),
        ("mohammad", {
            "name": "محمد مکمل",
            "email": "mohammad.mokamel@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110025",
            "role": "CONSULTANT",
            "department": "مشارکت",
            "jobTitle": "مشاور مشارکت",
            "specialty": "زمین و مشارکت در ساخت",
            "experience": "۱۲ سال",
            "showOnWebsite": True,
            "rating": 4.7,
            "deals": 19,
        }),
        ("nazanin", {
            "name": "نازنین پرنیان",
            "email": "nazanin.parnian@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110026",
            "role": "CONSULTANT",
            "department": "پیش‌فروش",
            "jobTitle": "مشاور پیش‌فروش",
            "specialty": "پروژه‌های نوساز",
            "experience": "۴ سال",
            "showOnWebsite": True,
            "rating": 4.4,
            "deals": 22,
        }),
        ("mehran", {
            "name": "مهران عابد",
            "email": "mehran.abed@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110027",
            "role": "CONSULTANT",
            "department": "سرمایه‌گذاری",
            "jobTitle": "مشاور سرمایه‌گذاری",
            "specialty": "بازدهی اجاره و رشد قیمت",
            "experience": "۸ سال",
            "showOnWebsite": True,
            "rating": 4.6,
            "deals": 31,
        }),
        ("mahyar", {
            "name": "مهیار قلی‌وند",
            "email": "mahyar.gholivand@paliz.ir",
            "password": DEMO_PASSWORD,
            "phone": "09121110028",
            "role": "CONSULTANT",
            "department": "فروش",
            "jobTitle": "مشاور فروش لوکس",
            "specialty": "نیاوران و فرمانیه",
            "experience": "۹ سال",
            "showOnWebsite": True,
            "rating": 4.8,
            "deals": 29,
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
            print(f"created user {key} {created['name']} ({created['role']})")

    # ---- Customers (reuse by mobile) ----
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
        # Dedicated trash scenario rows (soft-deleted later)
        ("C15", {"name": "کیان تیراژی (حذف‌شده)", "mobile": "09123001015", "phone": "02122001015", "nationalCode": "0012346015", "roles": ["BUYER"], "assignedConsultantId": C["araz"], "tags": ["سطل‌زباله", "SEED"], "notes": "SEED-TRASH مشتری آزمایشی برای سطل زباله."}),
        ("C16", {"name": "مالک فایل آرشیو", "mobile": "09123001016", "phone": "02122001016", "nationalCode": "0012346016", "roles": ["SELLER"], "assignedConsultantId": C["afshin"], "tags": ["سطل‌زباله"], "notes": "مالک فایل ملکی که به سطل زباله می‌رود."}),
    ]

    cust = {}
    trash_customers = {t["title"]: t for t in get("/trash?entityType=customer&limit=100").get("data", [])}
    for key, body in customers_spec:
        existing = get(f"/customers?search={body['mobile']}&limit=10")
        found = next((r for r in existing["data"] if r.get("mobile") == body["mobile"]), None)
        if found:
            cust[key] = found
            print(f"reuse {key} {found['name']}")
        elif body["name"] in trash_customers:
            t = trash_customers[body["name"]]
            cust[key] = {"id": t["id"], "name": t["title"], "mobile": body["mobile"]}
            print(f"reuse {key} from trash")
        else:
            cust[key] = post("/customers", body)
            print(f"created {key} {cust[key]['name']}")

    # ---- Leads ----
    leads_spec = [
        ("L1", {
            "customerId": cust["C1"]["id"], "intent": "BUY", "stage": "NEGOTIATION", "source": "PHONE",
            "budgetMin": 5000000000, "budgetMax": 8000000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["سعادت‌آباد", "شهرک غرب"],
            "areaMin": 80, "areaMax": 140, "roomsMin": 2,
            "notes": "بازدید دوم انجام شد؛ روی فایل سعادت‌آباد متمرکز است.",
            "assignedConsultantId": C["araz"],
        }),
        ("L2", {
            "customerId": cust["C3"]["id"], "intent": "RENT", "stage": "INTERESTED", "source": "REFERRAL",
            "mortgageMax": 2000000000, "rentMax": 30000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["الهیه", "فرشته"],
            "areaMin": 80, "areaMax": 120, "roomsMin": 2,
            "notes": "ترجیح واحد نورگیر با آسانسور و پارکینگ.",
            "assignedConsultantId": C["ainaz"],
        }),
        ("L3", {
            "customerId": cust["C5"]["id"], "intent": "BUY", "stage": "CONTACTED", "source": "WALK_IN",
            "budgetMin": 15000000000, "budgetMax": 30000000000,
            "propertyTypes": ["APARTMENT", "VILLA"], "preferredAreas": ["نیاوران", "فرمانیه", "زعفرانیه"],
            "areaMin": 150, "areaMax": 400, "roomsMin": 3,
            "notes": "بعد از فروش واحد فعلی وارد مذاکره جدی می‌شود.",
            "assignedConsultantId": C["afshin"],
        }),
        ("L4", {
            "customerId": cust["C6"]["id"], "intent": "BUY", "stage": "NEGOTIATION", "source": "ONLINE",
            "budgetMin": 7000000000, "budgetMax": 10000000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["پونک", "جنت‌آباد"],
            "areaMin": 90, "areaMax": 140, "roomsMin": 2,
            "notes": "پیش‌فروش با چک‌های سازنده قابل قبول است.",
            "assignedConsultantId": C["nazanin"],
        }),
        ("L5", {
            "customerId": cust["C8"]["id"], "intent": "RENT", "stage": "NEW", "source": "PHONE",
            "mortgageMax": 800000000, "rentMax": 45000000,
            "propertyTypes": ["OFFICE"], "preferredAreas": ["ونک", "آرژانتین"],
            "areaMin": 50, "areaMax": 90, "roomsMin": 1,
            "notes": "نیاز به قرارداد یک‌ساله با امکان تمدید.",
            "assignedConsultantId": C["reza"],
        }),
        ("L6", {
            "customerId": cust["C10"]["id"], "intent": "BUY", "stage": "INTERESTED", "source": "REFERRAL",
            "budgetMin": 8000000000, "budgetMax": 20000000000,
            "propertyTypes": ["LAND", "APARTMENT"], "preferredAreas": ["سعادت‌آباد", "پونک", "تهرانپارس"],
            "areaMin": 100, "areaMax": 300,
            "notes": "اولویت با فایل‌هایی که قابلیت اجاره سریع دارند.",
            "assignedConsultantId": C["mehran"],
        }),
        ("L7", {
            "customerId": cust["C13"]["id"], "intent": "BUY", "stage": "LOST", "source": "ONLINE",
            "budgetMin": 3000000000, "budgetMax": 4500000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["یوسف‌آباد", "ونک"],
            "areaMin": 70, "areaMax": 100, "roomsMin": 2,
            "notes": "بودجه با قیمت بازار همخوان نبود؛ فعلاً منصرف شد.",
            "assignedConsultantId": C["afshin"],
        }),
        ("L8", {
            "customerId": cust["C14"]["id"], "intent": "BUY", "stage": "CONTACTED", "source": "WALK_IN",
            "budgetMin": 10000000000, "budgetMax": 16000000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["پاسداران", "دولت"],
            "areaMin": 100, "areaMax": 160, "roomsMin": 3,
            "notes": "ترجیح نوساز با پارکینگ و انباری.",
            "assignedConsultantId": C["mehran"],
        }),
        ("L9", {
            "customerId": cust["C1"]["id"], "intent": "RENT", "stage": "NEW", "source": "PHONE",
            "mortgageMax": 1500000000, "rentMax": 25000000,
            "propertyTypes": ["APARTMENT"], "preferredAreas": ["سعادت‌آباد", "پونک"],
            "areaMin": 70, "areaMax": 110, "roomsMin": 2,
            "notes": "اجاره موقت تا زمان بستن معامله خرید.",
            "assignedConsultantId": C["araz"],
        }),
    ]

    leads = {}
    for key, body in leads_spec:
        existing = get(f"/leads?customerId={body['customerId']}&intent={body['intent']}&limit=20")
        found = next((r for r in existing["data"] if r.get("notes") == body.get("notes")), None)
        if found:
            leads[key] = found
            print(f"reuse {key} stage={found['stage']}")
        else:
            leads[key] = post("/leads", body)
            print(f"created {key} stage={leads[key]['stage']}")

    # ---- Properties ----
    def prop(title, owner_key, deal_type, consultant, **kw):
        body = {
            "title": title,
            "code": kw.pop("code", ""),
            "province": "تهران",
            "city": "تهران",
            "district": kw.pop("district", "مرکز"),
            "street": kw.pop("street", "خیابان اصلی"),
            "alley": kw.pop("alley", "کوچه ۱"),
            "plaque": kw.pop("plaque", "۱"),
            "unitNumber": kw.pop("unitNumber", "۱"),
            "buildingFloors": kw.pop("buildingFloors", 5),
            "unitsPerFloor": kw.pop("unitsPerFloor", "۲"),
            "buildingAge": kw.pop("buildingAge", "1400"),
            "fullAddress": kw.pop("fullAddress", ""),
            "usageType": kw.pop("usageType", "RESIDENTIAL"),
            "dealType": deal_type,
            "ownerCustomerId": cust[owner_key]["id"],
            "ownerName": cust[owner_key]["name"],
            "ownerMobile": cust[owner_key]["mobile"],
            "consultantId": consultant,
            "status": "AVAILABLE",
            "priceNotes": kw.pop("priceNotes", "قیمت توافقی طبق بازدید"),
            "paymentCash": kw.pop("paymentCash", True),
            "architectureStyle": kw.pop("architectureStyle", "MODERN"),
            "parkingType": kw.pop("parkingType", "ONE"),
            "facadeMaterial": kw.pop("facadeMaterial", "STONE"),
            "flooringType": kw.pop("flooringType", "CERAMIC"),
            "cabinetType": kw.pop("cabinetType", "MDF"),
            "guardName": kw.pop("guardName", "نگهبان ساختمان"),
            "guardPhone": kw.pop("guardPhone", "09121234567"),
            "propertyCondition": kw.pop("propertyCondition", "GOOD"),
            "unitPosition": kw.pop("unitPosition", "SOUTH"),
            "deedStatuses": kw.pop("deedStatuses", ["SINGLE_SHEET"]),
            "deliveryStatus": kw.pop("deliveryStatus", "IMMEDIATE"),
            "amenities": kw.pop("amenities", ["آسانسور", "پارکینگ"]),
            "introductionMethod": kw.pop("introductionMethod", "PHONE"),
            "fileOwnership": kw.pop("fileOwnership", "AGENCY"),
            "publicNotes": kw.pop("publicNotes", kw.get("description", "SEED public")),
            "images": kw.pop("images", ["https://placehold.co/800x600/png?text=SEED"]),
            "coordinates": kw.pop("coordinates", {"lat": 35.6892, "lng": 51.3890}),
            **kw,
        }
        if not body.get("fullAddress"):
            body["fullAddress"] = body.get("address") or f"{body['city']}، {body['district']}"
        if deal_type in ("SALE", "PRE_SALE") and not body.get("priceNegotiable"):
            body.setdefault("pricePerMeter", max(1, int(body.get("price", 0) / max(body.get("area", 1), 1))))
        return body

    props_spec = [
        ("P1", prop(
            "آپارتمان ۱۲۰ متری سعادت‌آباد", "C2", "SALE", C["araz"],
            address="سعادت‌آباد، خیابان سرو شرقی، پلاک ۴۲", district="سعادت‌آباد",
            area=120, price=12500000000, propertyType="APARTMENT", rooms=3, floor=5,
            parking=True, elevator=True, warehouse=True, buildingAge="1403",
            description="نورگیر جنوبی، بازسازی‌شده، سند تک‌برگ.",
            coordinates={"lat": 35.7805, "lng": 51.3752},
        )),
        ("P2", prop(
            "آپارتمان ۹۵ متری اجاره‌ای الهیه", "C4", "RENT", C["ainaz"],
            address="الهیه، خیابان فرشته، کوچه گلستان", district="الهیه",
            area=95, price=0, mortgage=1800000000, rent=25000000,
            propertyType="APARTMENT", rooms=2, floor=6,
            parking=True, elevator=True, warehouse=True, buildingAge="1398",
            description="نیمه‌مبله، آماده تحویل فوری.",
            coordinates={"lat": 35.7972, "lng": 51.4241},
        )),
        ("P3", prop(
            "آپارتمان ۱۱۰ متری شهرک غرب", "C5", "SALE", C["afshin"],
            address="شهرک غرب، فاز ۴، خیابان ایراندخت", district="شهرک غرب",
            area=110, price=9800000000, propertyType="APARTMENT", rooms=2, floor=3,
            parking=True, elevator=True, warehouse=False, buildingAge="1393",
            description="ملک فعلی آقای کریمی برای فروش جهت تعویض.",
            coordinates={"lat": 35.7578, "lng": 51.3759},
        )),
        ("P4", prop(
            "پیش‌فروش آپارتمان پونک", "C7", "PRE_SALE", C["nazanin"],
            address="پونک، خیابان سردار جنگل", district="پونک",
            area=115, price=9000000000, propertyType="APARTMENT", rooms=3, floor=8,
            parking=True, elevator=True, warehouse=True, buildingAge="1404",
            description="تحویل ۱۴۰۵؛ ۲۰٪ نقد، مانده طی اقساط سازنده.",
            coordinates={"lat": 35.7621, "lng": 51.3348},
        )),
        ("P5", prop(
            "دفتر کار ۷۵ متری ونک", "C9", "RENT", C["reza"],
            address="ونک، خیابان برزیل، پلاک ۱۸", district="ونک",
            area=75, price=0, mortgage=600000000, rent=42000000,
            propertyType="OFFICE", rooms=2, floor=4, usageType="OFFICE",
            parking=True, elevator=True, warehouse=False, buildingAge="1399",
            description="مناسب تیم کوچک؛ دسترسی عالی به بزرگراه.",
            coordinates={"lat": 35.7570, "lng": 51.4105},
        )),
        ("P6", prop(
            "ویلای ۳۵۰ متری نیاوران", "C11", "SALE", C["mahyar"],
            address="نیاوران، خیابان یاسر", district="نیاوران",
            area=350, price=28000000000, propertyType="VILLA", rooms=5, floor=2,
            parking=True, elevator=False, warehouse=True, buildingAge="1392",
            description="ویلای دوبلکس با حیاط و استخر؛ سند تک‌برگ.",
            coordinates={"lat": 35.8168, "lng": 51.4702},
        )),
        ("P7", {
            "title": "زمین ۲۲۰ متری مشارکت تهرانپارس",
            "city": "تهران",
            "district": "تهرانپارس",
            "address": "تهرانپارس، خیابان ۱۹۶ غربی",
            "area": 220,
            "propertyType": "LAND",
            "dealType": "PARTICIPATION",
            "status": "AVAILABLE",
            "ownerCustomerId": cust["C12"]["id"],
            "ownerName": cust["C12"]["name"],
            "ownerMobile": cust["C12"]["mobile"],
            "consultantId": C["mohammad"],
            "description": "زمین مناسب مشارکت ۵ طبقه؛ جواز در حال پیگیری.",
            "coordinates": {"lat": 35.7412, "lng": 51.5355},
            "fileOwnership": "AGENCY",
            "images": ["https://placehold.co/800x600/png?text=SEED-LAND"],
            "participation": {
                "fileRange": "تهرانپارس شرقی",
                "neighborhood": "تهرانپارس",
                "street": "۱۹۶ غربی",
                "alley": "فرعی ۱",
                "plaque": "۱۲",
                "landArea": 220,
                "landFrontage": 12,
                "landPosition": "TWO_SIDE",
                "currentUsage": "مسکونی کلنگی",
                "ownershipModel": "SINGLE",
                "permitStatus": "IN_PROGRESS",
                "allowedFloors": 5,
                "allowedDensity": 180,
                "occupancyRatio": 60,
                "buildableUnits": 10,
                "approxUsefulArea": 900,
                "ownersSharePercent": 50,
                "builderSharePercent": 50,
                "totalBlaavaz": 0,
                "valuationAddendum": "طبق کارشناسی روز",
                "buildProposalTime": "۳ ماه",
                "expectedMaterialCost": 0,
                "proposedContractType": "PERCENTAGE",
                "consultantNotes": "SEED مشارکت",
                "documents": ["سند تک‌برگ"],
                "giftSuite": "NOT_BUILDABLE",
                "owners": [{
                    "name": cust["C12"]["name"],
                    "phone": cust["C12"]["mobile"],
                    "shareArea": 220,
                    "deedStatus": "تک‌برگ",
                    "qarzAmount": 0,
                    "paymentTime": "هنگام عقد",
                    "notes": "مالک اصلی زمین",
                }],
            },
        }),
        ("P8", prop(
            "آپارتمان اجاره‌ای پاسداران", "C14", "RENT", C["mehran"],
            address="پاسداران، خیابان بوستان نهم", district="پاسداران",
            area=105, price=0, mortgage=2000000000, rent=28000000,
            propertyType="APARTMENT", rooms=2, floor=4,
            parking=True, elevator=True, warehouse=True, buildingAge="1397",
            description="عرضه اجاره متعلق به آقای صادقی.",
            coordinates={"lat": 35.7789, "lng": 51.4688},
        )),
        ("P9", prop(
            "آپارتمان ۹۰ متری یوسف‌آباد", "C2", "SALE", C["araz"],
            address="یوسف‌آباد، خیابان ابن سینا", district="یوسف‌آباد",
            area=90, price=7800000000, propertyType="APARTMENT", rooms=2, floor=2,
            parking=True, elevator=False, warehouse=False, buildingAge="1388",
            description="واحد دوم خانم کاظمی؛ بدون معامله فعال.",
            coordinates={"lat": 35.7288, "lng": 51.4051},
        )),
        ("P10", prop(
            "آپارتمان ۷۵ متری آرشیو تجریش", "C16", "SALE", C["afshin"],
            address="تجریش، خیابان دربند", district="تجریش",
            area=75, price=6200000000, propertyType="APARTMENT", rooms=2, floor=1,
            parking=False, elevator=False, warehouse=False, buildingAge="1385",
            description="SEED-TRASH فایل ملکی برای سطل زباله.",
            publicNotes="SEED-TRASH property — soft delete target",
            coordinates={"lat": 35.8044, "lng": 51.4285},
        )),
    ]

    props = {}
    trash_props = {t["title"]: t for t in get("/trash?entityType=property&limit=100").get("data", [])}
    for key, body in props_spec:
        q = urllib.parse.quote(body["title"])
        existing = get(f"/properties?search={q}&limit=20")
        found = next(
            (r for r in existing["data"]
             if r.get("title") == body["title"] and r.get("ownerCustomerId") == body.get("ownerCustomerId")),
            None,
        )
        if found:
            props[key] = found
            print(f"reuse {key} {found.get('code')} status={found.get('status')}")
        elif body["title"] in trash_props:
            t = trash_props[body["title"]]
            props[key] = {"id": t["id"], "code": t.get("code"), "title": t["title"], "ownerCustomerId": body.get("ownerCustomerId")}
            print(f"reuse {key} from trash {t.get('code')}")
        else:
            props[key] = post("/properties", body)
            print(f"created {key} {props[key].get('code')}")

    put(f"/leads/{leads['L1']['id']}", {"matchedPropertyIds": [props["P1"]["id"]], "stage": "NEGOTIATION"})
    put(f"/leads/{leads['L2']['id']}", {"matchedPropertyIds": [props["P2"]["id"]]})
    put(f"/leads/{leads['L4']['id']}", {"matchedPropertyIds": [props["P4"]["id"]]})
    put(f"/leads/{leads['L5']['id']}", {"matchedPropertyIds": [props["P5"]["id"]], "stage": "CONTACTED"})

    # ---- Deals ----
    deals_list = get("/deals?limit=100")
    existing_notes = {d.get("notes"): d for d in deals_list.get("data", [])}
    deals = {}

    note_d1 = "SEED-D1 فروش موفق سعادت‌آباد پس از بازدید دوم"
    if note_d1 in existing_notes:
        deals["D1"] = existing_notes[note_d1]
        print("reuse D1", deals["D1"]["status"])
    else:
        d = post("/deals", {
            "type": "SALE",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P1"]["id"],
            "leadId": leads["L1"]["id"],
            "primaryConsultantId": C["araz"],
            "parties": [
                {"customerId": cust["C1"]["id"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["C2"]["id"], "role": "SELLER", "isPrimary": True},
            ],
            "financials": {
                "agreedPrice": 12200000000,
                "depositAmount": 500000000,
                "paymentTerms": "۳۰٪ هنگام قرارداد، مانده هنگام سند",
                "currency": "IRR",
            },
            "commission": {
                "totalAmount": 244000000,
                "fromDemandSide": 122000000,
                "fromSupplySide": 122000000,
                "consultantShareAmount": 170800000,
                "agencyShareAmount": 73200000,
                "settlementStatus": "UNSETTLED",
            },
            "contract": {"status": "NONE", "kind": "SALE_AGREEMENT"},
            "expectedCloseDate": "2026-09-20T00:00:00Z",
            "notes": note_d1,
        })
        d = transition(d["id"], "AGREED", note="توافق روی ۱۲٫۲ میلیارد")
        put(f"/deals/{d['id']}", {
            "contract": {
                "status": "SIGNED",
                "kind": "SALE_AGREEMENT",
                "number": "M-1404-101",
                "signedAt": "2026-09-12T12:00:00Z",
            }
        })
        d = transition(d["id"], "UNDER_CONTRACT", note="مبایعه‌نامه امضا شد")
        d = transition(d["id"], "CLOSED", note="سند زده شد؛ کلید تحویل گردید")
        put(f"/deals/{d['id']}", {
            "commission": {"settlementStatus": "SETTLED", "settledAt": "2026-09-13T10:00:00Z"}
        })
        deals["D1"] = get(f"/deals/{d['id']}")
        print("created D1", deals["D1"]["code"], deals["D1"]["status"])

    note_d2 = "SEED-D2 رهن‌اجاره الهیه — قرارداد امضا، تحویل به‌زودی"
    if note_d2 in existing_notes:
        deals["D2"] = existing_notes[note_d2]
        print("reuse D2", deals["D2"]["status"])
    else:
        d = post("/deals", {
            "type": "RENT",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P2"]["id"],
            "leadId": leads["L2"]["id"],
            "primaryConsultantId": C["ainaz"],
            "parties": [
                {"customerId": cust["C3"]["id"], "role": "TENANT", "isPrimary": True},
                {"customerId": cust["C4"]["id"], "role": "LANDLORD", "isPrimary": True},
            ],
            "financials": {
                "mortgageAmount": 1800000000,
                "rentAmount": 25000000,
                "rentDurationMonths": 12,
                "leaseStart": "2026-10-01T00:00:00Z",
                "leaseEnd": "2027-09-30T00:00:00Z",
                "paymentTerms": "رهن کامل هنگام قرارداد؛ اجاره اول هر ماه",
                "currency": "IRR",
            },
            "commission": {
                "totalAmount": 50000000,
                "fromDemandSide": 25000000,
                "fromSupplySide": 25000000,
                "consultantShareAmount": 35000000,
                "agencyShareAmount": 15000000,
                "settlementStatus": "UNSETTLED",
            },
            "contract": {"status": "NONE", "kind": "LEASE"},
            "expectedCloseDate": "2026-10-01T00:00:00Z",
            "notes": note_d2,
        })
        d = transition(d["id"], "AGREED")
        put(f"/deals/{d['id']}", {
            "contract": {
                "status": "SIGNED",
                "kind": "LEASE",
                "number": "L-1404-44",
                "signedAt": "2026-09-13T16:00:00Z",
            }
        })
        d = transition(d["id"], "UNDER_CONTRACT", note="اجاره‌نامه امضا شد")
        deals["D2"] = d
        print("created D2", d["code"], d["status"])

    note_d3 = "SEED-D3 مذاکره ویلا نیاوران با آقای کریمی"
    if note_d3 in existing_notes:
        deals["D3"] = existing_notes[note_d3]
        print("reuse D3", deals["D3"]["status"])
    else:
        d = post("/deals", {
            "type": "SALE",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P6"]["id"],
            "leadId": leads["L3"]["id"],
            "primaryConsultantId": C["mahyar"],
            "collaboratorIds": [C["afshin"]],
            "parties": [
                {"customerId": cust["C5"]["id"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["C11"]["id"], "role": "SELLER", "isPrimary": True},
            ],
            "financials": {
                "agreedPrice": 26500000000,
                "depositAmount": 1000000000,
                "paymentTerms": "پیشنهاد اولیه؛ هنوز قطعی نشده",
                "currency": "IRR",
            },
            "notes": note_d3,
        })
        deals["D3"] = d
        print("created D3", d["code"], d["status"])

    note_d4 = "SEED-D4 توافق پیش‌فروش پونک"
    if note_d4 in existing_notes:
        deals["D4"] = existing_notes[note_d4]
        print("reuse D4", deals["D4"]["status"])
    else:
        d = post("/deals", {
            "type": "PRE_SALE",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P4"]["id"],
            "leadId": leads["L4"]["id"],
            "primaryConsultantId": C["nazanin"],
            "parties": [
                {"customerId": cust["C6"]["id"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["C7"]["id"], "role": "SELLER", "isPrimary": True},
            ],
            "financials": {
                "agreedPrice": 8800000000,
                "depositAmount": 1760000000,
                "paymentTerms": "۲۰٪ قرارداد، مانده اقساط سازنده تا تحویل",
                "currency": "IRR",
            },
            "commission": {
                "totalAmount": 176000000,
                "fromDemandSide": 88000000,
                "fromSupplySide": 88000000,
                "settlementStatus": "UNSETTLED",
            },
            "contract": {"status": "DRAFT", "kind": "PRE_SALE"},
            "notes": note_d4,
        })
        d = transition(d["id"], "AGREED", note="مبلغ ۸٫۸ میلیارد توافق شد")
        deals["D4"] = d
        print("created D4", d["code"], d["status"])

    note_d5 = "SEED-D5 دفتر ونک — در حال تنظیم اجاره‌نامه"
    if note_d5 in existing_notes:
        deals["D5"] = existing_notes[note_d5]
        print("reuse D5", deals["D5"]["status"])
    else:
        d = post("/deals", {
            "type": "RENT",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P5"]["id"],
            "leadId": leads["L5"]["id"],
            "primaryConsultantId": C["reza"],
            "parties": [
                {"customerId": cust["C8"]["id"], "role": "TENANT", "isPrimary": True},
                {"customerId": cust["C9"]["id"], "role": "LANDLORD", "isPrimary": True},
            ],
            "financials": {
                "mortgageAmount": 600000000,
                "rentAmount": 42000000,
                "rentDurationMonths": 12,
                "paymentTerms": "رهن + اجاره ماهانه",
                "currency": "IRR",
            },
            "commission": {
                "totalAmount": 42000000,
                "fromDemandSide": 21000000,
                "fromSupplySide": 21000000,
                "settlementStatus": "UNSETTLED",
            },
            "contract": {"status": "DRAFT", "kind": "LEASE"},
            "notes": note_d5,
        })
        d = transition(d["id"], "AGREED")
        d = transition(d["id"], "CONTRACT_PENDING", note="در صف تنظیم قرارداد بنگاه")
        deals["D5"] = d
        print("created D5", d["code"], d["status"])

    note_d6 = "SEED-D6 پیش‌نویس معامله خرید آقای صادقی — هنوز فایل قطعی نشده"
    if note_d6 in existing_notes:
        deals["D6"] = existing_notes[note_d6]
        print("reuse D6", deals["D6"]["status"])
    else:
        d = post("/deals", {
            "type": "SALE",
            "status": "DRAFT",
            "leadId": leads["L8"]["id"],
            "primaryConsultantId": C["mehran"],
            "parties": [
                {"customerId": cust["C14"]["id"], "role": "BUYER", "isPrimary": True},
            ],
            "notes": note_d6,
        })
        deals["D6"] = d
        print("created D6", d["code"], d["status"])

    note_d7 = "SEED-D7 لغو مذاکره یوسف‌آباد — انصراف خریدار"
    if note_d7 in existing_notes:
        deals["D7"] = existing_notes[note_d7]
        print("reuse D7", deals["D7"]["status"])
    else:
        d = post("/deals", {
            "type": "SALE",
            "status": "ACTIVE_NEGOTIATION",
            "propertyId": props["P9"]["id"],
            "leadId": leads["L7"]["id"],
            "primaryConsultantId": C["afshin"],
            "parties": [
                {"customerId": cust["C13"]["id"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["C2"]["id"], "role": "SELLER", "isPrimary": True},
            ],
            "financials": {
                "agreedPrice": 7600000000,
                "currency": "IRR",
            },
            "notes": note_d7,
        })
        d = transition(
            d["id"],
            "CANCELLED",
            cancelReason="انصراف خریدار به‌دلیل کسری بودجه",
            leadOutcome="LOST",
            note="بعد از بازدید سوم منصرف شد",
        )
        deals["D7"] = d
        print("created D7", d["code"], d["status"])

    note_d8 = "SEED-D8 پیش‌نویس برای سطل زباله — حذف نرم"
    if note_d8 in existing_notes:
        deals["D8"] = existing_notes[note_d8]
        print("reuse D8", deals["D8"]["status"])
    else:
        trash_deals = get("/trash?entityType=deal&limit=50").get("data", [])
        found_trash = next(
            (t for t in trash_deals if "SEED-D8" in (t.get("title") or "") or (t.get("statusAtDelete") == "DRAFT" and "سطل" in (t.get("title") or ""))),
            None,
        )
        if found_trash:
            deals["D8"] = {"id": found_trash["id"], "status": "DRAFT", "notes": note_d8, "code": found_trash.get("code")}
            print("reuse D8 from trash", found_trash.get("code"))
        else:
            d = post("/deals", {
                "type": "SALE",
                "status": "DRAFT",
                "title": "SEED-D8 پیش‌نویس سطل زباله",
                "primaryConsultantId": C["araz"],
                "parties": [
                    {"customerId": cust["C15"]["id"], "role": "BUYER", "isPrimary": True},
                ],
                "notes": note_d8,
            })
            deals["D8"] = d
            print("created D8", d["code"], d["status"])

    # ---- Sample activities (follow-ups: today / overdue / upcoming) ----
    def rfc3339(dt: datetime) -> str:
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    now = datetime.now(timezone.utc)
    activities_existing = get("/activities?limit=200&sortBy=scheduledAt&sortOrder=desc")
    activity_titles = {
        (a.get("title") or "") for a in activities_existing.get("data", [])
    }

    activities_spec = [
        (
            "SEED-A1 تماس پیگیری امروز — علی رضایی",
            {
                "customerId": cust["C1"]["id"],
                "leadId": leads["L1"]["id"],
                "type": "CALL",
                "title": "SEED-A1 تماس پیگیری امروز — علی رضایی",
                "description": "پیگیری وضعیت بازدید سعادت‌آباد؛ بودجه نقدی.",
                "status": "PENDING",
                "scheduledAt": rfc3339(now + timedelta(hours=2)),
                "consultantId": C["araz"],
            },
        ),
        (
            "SEED-A2 بازدید سررسیدگذشته — سارا احمدی",
            {
                "customerId": cust["C3"]["id"],
                "leadId": leads["L2"]["id"],
                "type": "VISIT",
                "title": "SEED-A2 بازدید سررسیدگذشته — سارا احمدی",
                "description": "بازدید واحد اجاره‌ای الهیه که زمانش گذشته؛ نیاز به پیگیری فوری.",
                "status": "PENDING",
                "scheduledAt": rfc3339(now - timedelta(days=2, hours=3)),
                "consultantId": C["ainaz"],
            },
        ),
        (
            "SEED-A3 جلسه پیش‌رو — نرگس حسینی",
            {
                "customerId": cust["C6"]["id"],
                "leadId": leads["L4"]["id"],
                "type": "MEETING",
                "title": "SEED-A3 جلسه پیش‌رو — نرگس حسینی",
                "description": "جلسه حضوری برای بررسی پیش‌فروش پونک.",
                "status": "PENDING",
                "scheduledAt": rfc3339(now + timedelta(days=3, hours=2)),
                "consultantId": C["nazanin"],
            },
        ),
        (
            "SEED-A4 تماس تکمیل‌شده — علی رضایی",
            {
                "customerId": cust["C1"]["id"],
                "leadId": leads["L1"]["id"],
                "type": "CALL",
                "title": "SEED-A4 تماس تکمیل‌شده — علی رضایی",
                "description": "تماس اولیه برای معرفی واحد سعادت‌آباد.",
                "status": "COMPLETED",
                "scheduledAt": rfc3339(now - timedelta(days=1, hours=4)),
                "completedAt": rfc3339(now - timedelta(days=1, hours=3)),
                "consultantId": C["araz"],
                "outcome": "INTERESTED",
                "outcomeNote": "علاقه‌مند به بازدید آخر هفته؛ بودجه نقدی تأیید شد.",
            },
        ),
    ]

    seeded_activities = {}
    for title_key, body in activities_spec:
        if title_key in activity_titles:
            found = next(
                (a for a in activities_existing["data"] if a.get("title") == title_key),
                None,
            )
            seeded_activities[title_key] = found
            print(f"reuse activity {title_key}")
        else:
            created = post("/activities", body)
            seeded_activities[title_key] = created
            print(f"created activity {title_key} @ {body['scheduledAt']}")

    # Link nextContactAt on negotiation lead (L1)
    put(
        f"/leads/{leads['L1']['id']}",
        {"nextContactAt": rfc3339(now + timedelta(days=1, hours=2))},
    )
    print(f"set nextContactAt on L1 → {rfc3339(now + timedelta(days=1, hours=2))}")

    # ---- Trash scenarios (order: deal → property → customer) ----
    trash_all = get("/trash?limit=100")
    trash_ids = {item.get("id") for item in trash_all.get("data", [])}

    d8_id = deals["D8"]["id"]
    if d8_id not in trash_ids:
        code, res = req("DELETE", f"/deals/{d8_id}", token)
        if code in (200, 204):
            print("trashed deal D8", deals["D8"].get("code"))
        elif code == 404:
            print("D8 already deleted")
        else:
            print(f"trash D8 skipped ({code}): {res}")
    else:
        print("reuse trash deal D8")

    if props["P10"]["id"] not in trash_ids:
        code, res = req("DELETE", f"/properties/{props['P10']['id']}", token)
        if code in (200, 204):
            print("trashed property P10", props["P10"].get("code"))
        elif code == 404:
            print("P10 already deleted")
        else:
            raise SystemExit(f"trash P10 -> {code}: {res}")
    else:
        print("reuse trash property P10")

    if cust["C15"]["id"] not in trash_ids:
        code, res = req("DELETE", f"/customers/{cust['C15']['id']}", token)
        if code in (200, 204):
            print("trashed customer C15")
        elif code == 404:
            print("C15 already deleted")
        else:
            active = get(f"/customers?search={cust['C15']['mobile']}&limit=5")
            still = next((r for r in active["data"] if r.get("id") == cust["C15"]["id"]), None)
            if still:
                raise SystemExit(f"trash C15 -> {code}: {res}")
            print("C15 not in active list (assume trash)")
    else:
        print("reuse trash customer C15")

    # Consultant-deleted items → each consultant's trash + admin deletion-log
    import subprocess
    import sys
    from pathlib import Path

    helper = Path(__file__).with_name("seed_consultant_trash.py")
    print("\n----- consultant trash seed -----")
    subprocess.check_call([sys.executable, str(helper)])

    print("\n===== SUMMARY =====")
    for name, path in [
        ("users", "/users?limit=100"),
        ("customers", "/customers?limit=100"),
        ("leads", "/leads?limit=100"),
        ("properties", "/properties?limit=100"),
        ("deals", "/deals?limit=100"),
        ("activities", "/activities?limit=100"),
        ("trash", "/trash?limit=100"),
        ("deletion-log", "/admin/deletion-log?limit=100"),
    ]:
        data = get(path)
        total = data.get("pagination", {}).get("total", data.get("total", len(data.get("data", []))))
        print(f"{name}: total={total}")

    print("\nAdmin trash (own deletes):")
    for t in get("/trash?limit=100").get("data", []):
        print(f"  {t.get('entityType')} | {t.get('code') or '-'} | {t.get('title')} | by {t.get('deletedByName')} ({t.get('deletedByRole')})")

    print("\nAdmin deletion-log (others' deletes):")
    for t in get("/admin/deletion-log?limit=100").get("data", []):
        print(f"  {t.get('entityType')} | {t.get('code') or '-'} | {t.get('title')} | by {t.get('deletedByName')} ({t.get('deletedByRole')})")

    print("\nSeed deals:")
    for d in get("/deals?limit=100")["data"]:
        if (d.get("notes") or "").startswith("SEED-"):
            print(f"  {d.get('code')} | {d.get('type')} | {d.get('status')} | {d.get('title')}")

    print("\nProperty statuses:")
    for key in ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9"]:
        p = get(f"/properties/{props[key]['id']}")
        print(f"  {key} {p.get('code')} | {p.get('dealType')} | {p.get('status')}")

    print("\nLead stages:")
    for key in ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9"]:
        l = get(f"/leads/{leads[key]['id']}")
        print(f"  {key} | {l.get('intent')} | {l.get('stage')}")

    print("\nSeed activities:")
    for a in get("/activities?limit=100&search=SEED-A")["data"]:
        if (a.get("title") or "").startswith("SEED-A"):
            print(f"  {a.get('type')} | {a.get('status')} | {a.get('scheduledAt')} | {a.get('title')}")

    print("\nDeal stats:", json.dumps(get("/deals/stats/summary"), ensure_ascii=False))
    print("\nDONE")


if __name__ == "__main__":
    main()
