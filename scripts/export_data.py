#!/usr/bin/env python3
"""
Export script for AMLAK database:
Exports 'properties' (فایل‌های ملکی) and 'leads' (لیدها و تقاضاها)
to UTF-8 BOM CSV (Excel-ready) and JSON formats.
"""

import os
import sys
import csv
import json
from datetime import datetime
from bson import ObjectId
from pymongo import MongoClient

# Configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DATABASE", "amlak")
OUTPUT_DIR = os.getenv("OUTPUT_DIR", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "exports")))

DEAL_TYPE_MAP = {
    "SALE": "فروش",
    "PRE_SALE": "پیش‌فروش",
    "RENT": "رهن و اجاره",
    "PARTICIPATION": "مشارکت",
}

PROP_TYPE_MAP = {
    "APARTMENT": "آپارتمان",
    "HOUSE": "ویلایی",
    "VILLA": "ویلایی",
    "OFFICE": "اداری",
    "SHOP": "مغازه",
    "LAND": "زمین",
    "OLD_BUILDING": "کلنگی",
    "COMMERCIAL_RESIDENTIAL": "تجاری مسکونی",
    "WHOLE_BUILDING": "یکجا",
}

STATUS_MAP = {
    "AVAILABLE": "فعال",
    "RESERVED": "رزرو شده",
    "SOLD": "فروخته شده",
    "RENTED": "اجاره داده شده",
    "ARCHIVED": "آرشیو",
    "DRAFT": "پیش‌نویس",
}

STAGE_MAP = {
    "NEW": "جدید",
    "CONTACTED": "تماس گرفته شد",
    "INTERESTED": "علاقه‌مند / پیگیری",
    "NEGOTIATION": "در حال مذاکره",
    "CLOSED": "موفق / بسته شده",
    "LOST": "ناموفق / از دست رفته",
}

INTENT_MAP = {
    "BUY": "خرید",
    "RENT": "رهن و اجاره",
}

SOURCE_MAP = {
    "PHONE": "تلفنی",
    "SITE": "وبسایت",
    "IN_PERSON": "حضوری",
    "REFERRAL": "معرف",
    "PANEL": "پنل مدیریت",
}

class MongoJSONEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, ObjectId):
            return str(o)
        if isinstance(o, datetime):
            return o.strftime("%Y-%m-%d %H:%M:%S")
        return super().default(o)

def format_date(dt):
    if not dt:
        return ""
    if isinstance(dt, datetime):
        return dt.strftime("%Y-%m-%d %H:%M:%S")
    return str(dt)

def format_num(val):
    if val is None or val == 0:
        return ""
    if isinstance(val, (int, float)):
        return f"{val:,.0f}" if float(val).is_integer() else f"{val:,.2f}"
    return str(val)

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"[*] Connecting to MongoDB at {MONGO_URI} (DB: {MONGO_DB})...")
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    db = client[MONGO_DB]

    # Pre-cache users for fast consultant lookup
    users_col = db["users"]
    users_map = {}
    for u in users_col.find({}, {"publicId": 1, "name": 1, "phone": 1}):
        pid = u.get("publicId") or str(u.get("_id"))
        users_map[pid] = u.get("name", "")

    # Pre-cache customers for lead customer lookup
    customers_col = db["customers"]
    customers_map = {}
    for c in customers_col.find({}, {"publicId": 1, "name": 1, "mobile": 1, "phone": 1}):
        pid = c.get("publicId") or str(c.get("_id"))
        customers_map[pid] = {
            "name": c.get("name", ""),
            "mobile": c.get("mobile") or c.get("phone", "")
        }

    # ==========================================
    # 1. Export Properties
    # ==========================================
    props_col = db["properties"]
    properties = list(props_col.find({}))
    print(f"[*] Found {len(properties)} properties.")

    # Write JSON (full raw data without heavy embeddings)
    props_json_path = os.path.join(OUTPUT_DIR, "properties.json")
    props_clean_for_json = []
    for p in properties:
        p_copy = dict(p)
        # omit embedding vector from JSON export to keep file size reasonable
        p_copy.pop("embedding", None)
        props_clean_for_json.append(p_copy)

    with open(props_json_path, "w", encoding="utf-8") as f:
        json.dump(props_clean_for_json, f, ensure_ascii=False, indent=2, cls=MongoJSONEncoder)
    print(f"[+] Properties JSON exported to: {props_json_path}")

    # Write CSV (UTF-8 BOM for Excel compatibility)
    props_csv_path = os.path.join(OUTPUT_DIR, "properties.csv")
    prop_headers = [
        "کد ملک",
        "عنوان",
        "نوع معامله",
        "نوع ملک",
        "وضعیت",
        "استان",
        "شهر",
        "محله",
        "آدرس دقیق",
        "متراژ (مترمربع)",
        "تعداد خواب",
        "طبقه",
        "قیمت کل (تومان)",
        "قیمت هر متر (تومان)",
        "مبلغ رهن (تومان)",
        "مبلغ اجاره (تومان)",
        "پارکینگ",
        "آسانسور",
        "انباری",
        "نام مالک",
        "شماره مالک",
        "مشاور مربوطه",
        "امکانات",
        "توضیحات",
        "تاریخ ثبت",
    ]

    with open(props_csv_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(prop_headers)
        for p in properties:
            amenities = p.get("amenities") or []
            if isinstance(amenities, list):
                amenities_str = " ، ".join(amenities)
            else:
                amenities_str = str(amenities)

            consultant_id = p.get("consultantId", "")
            consultant_name = users_map.get(consultant_id, consultant_id)

            writer.writerow([
                p.get("code", ""),
                p.get("title", ""),
                DEAL_TYPE_MAP.get(p.get("dealType", ""), p.get("dealType", "")),
                PROP_TYPE_MAP.get(p.get("propertyType", ""), p.get("propertyType", "")),
                STATUS_MAP.get(p.get("status", ""), p.get("status", "")),
                p.get("province", ""),
                p.get("city", ""),
                p.get("district", ""),
                p.get("fullAddress") or p.get("address", ""),
                format_num(p.get("area")),
                p.get("rooms", ""),
                p.get("floor", ""),
                format_num(p.get("price")),
                format_num(p.get("pricePerMeter")),
                format_num(p.get("mortgage")),
                format_num(p.get("rent")),
                "دارد" if p.get("parking") else "ندارد",
                "دارد" if p.get("elevator") else "ندارد",
                "دارد" if p.get("warehouse") else "ندارد",
                p.get("ownerName", ""),
                p.get("ownerMobile", ""),
                consultant_name,
                amenities_str,
                p.get("description", ""),
                format_date(p.get("createdAt")),
            ])
    print(f"[+] Properties CSV exported to: {props_csv_path}")

    # ==========================================
    # 2. Export Leads
    # ==========================================
    leads_col = db["leads"]
    leads = list(leads_col.find({}))
    print(f"[*] Found {len(leads)} leads.")

    # Write JSON
    leads_json_path = os.path.join(OUTPUT_DIR, "leads.json")
    with open(leads_json_path, "w", encoding="utf-8") as f:
        json.dump(leads, f, ensure_ascii=False, indent=2, cls=MongoJSONEncoder)
    print(f"[+] Leads JSON exported to: {leads_json_path}")

    # Write CSV (UTF-8 BOM for Excel)
    leads_csv_path = os.path.join(OUTPUT_DIR, "leads.csv")
    lead_headers = [
        "شناسه لید",
        "نام مشتری / متقاضی",
        "شماره تماس مشتری",
        "نوع تقاضا",
        "مرحله / وضعیت لید",
        "منبع لید",
        "حداقل بودجه (تومان)",
        "حداکثر بودجه (تومان)",
        "حداکثر رهن (تومان)",
        "حداکثر اجاره (تومان)",
        "نوع ملک درخواستی",
        "محله‌های ترجیحی",
        "حداقل متراژ",
        "حداکثر متراژ",
        "حداقل خواب",
        "مشاور مسئول",
        "یادداشت‌ها و توضیحات",
        "تاریخ ثبت لید",
        "تاریخ آخرین بروزرسانی",
    ]

    with open(leads_csv_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(lead_headers)
        for l in leads:
            cust_id = l.get("customerId", "")
            cust_info = customers_map.get(cust_id, {})
            cust_name = cust_info.get("name", "")
            cust_mobile = cust_info.get("mobile", "")

            consultant_id = l.get("assignedConsultantId", "")
            consultant_name = users_map.get(consultant_id, consultant_id)

            prop_types = l.get("propertyTypes") or []
            prop_types_farsi = [PROP_TYPE_MAP.get(pt, pt) for pt in prop_types]

            pref_areas = l.get("preferredAreas") or []

            writer.writerow([
                str(l.get("_id", "")),
                cust_name,
                cust_mobile,
                INTENT_MAP.get(l.get("intent", ""), l.get("intent", "")),
                STAGE_MAP.get(l.get("stage", ""), l.get("stage", "")),
                SOURCE_MAP.get(l.get("source", ""), l.get("source", "")),
                format_num(l.get("budgetMin")),
                format_num(l.get("budgetMax")),
                format_num(l.get("mortgageMax")),
                format_num(l.get("rentMax")),
                " ، ".join(prop_types_farsi),
                " ، ".join(pref_areas),
                format_num(l.get("areaMin")),
                format_num(l.get("areaMax")),
                l.get("roomsMin", "") if l.get("roomsMin") is not None else "",
                consultant_name,
                l.get("notes", ""),
                format_date(l.get("createdAt")),
                format_date(l.get("updatedAt")),
            ])
    print(f"[+] Leads CSV exported to: {leads_csv_path}")
    print("\n[✔] All exports completed successfully!")

if __name__ == "__main__":
    main()
