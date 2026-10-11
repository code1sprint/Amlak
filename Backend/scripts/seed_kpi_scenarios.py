#!/usr/bin/env python3
"""One-shot purge of CRM operational data + realistic KPI scenario seed.

Does NOT hook into API boot / go run. Safe to re-run any time:

    python3 Backend/scripts/seed_kpi_scenarios.py

KEEP: users, agency, role_permissions, security_policy, sms_settings,
      landing, sessions, rotated_refresh_tokens
PURGE: customers, leads, properties, deals, activities, sms_logs

Does not touch users.rating or users.deals (landing marketing fields).
Does not invent skipped middle stages in stageHistory.
Every operational name / note / code is prefixed with [KPI].
"""
from __future__ import annotations

import os
import secrets
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

try:
    from bson import ObjectId
    from pymongo import MongoClient
    from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
except ImportError:
    print("Installing pymongo …", file=sys.stderr)
    import subprocess

    subprocess.check_call([sys.executable, "-m", "pip", "install", "--break-system-packages", "pymongo"])
    from bson import ObjectId
    from pymongo import MongoClient
    from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError


REPO = Path(__file__).resolve().parents[2]
BACKEND = REPO / "Backend"
TEHRAN = ZoneInfo("Asia/Tehran")
UTC = timezone.utc

KEEP_COLLECTIONS = (
    "users",
    "agency",
    "role_permissions",
    "security_policy",
    "sms_settings",
    "landing",
    "sessions",
    "rotated_refresh_tokens",
)
PURGE_COLLECTIONS = (
    "customers",
    "leads",
    "properties",
    "deals",
    "activities",
    "sms_logs",
)

CONSULTANT_PASSWORD = "Demo1234!"
NEW_CONSULTANT_SPEC = (
    {
        "key": "strong",
        "name": "[KPI] نیما صالحی",
        "email": "kpi.nima.salehi@paliz.ir",
        "phone": "09121119001",
        "department": "فروش",
        "jobTitle": "مشاور فروش",
        "specialty": "آپارتمان منطقه ۲",
    },
    {
        "key": "mid",
        "name": "[KPI] سارا بهرامی",
        "email": "kpi.sara.bahrami@paliz.ir",
        "phone": "09121119002",
        "department": "اجاره",
        "jobTitle": "مشاور اجاره",
        "specialty": "رهن و اجاره مسکونی",
    },
    {
        "key": "light",
        "name": "[KPI] کامران تقوی",
        "email": "kpi.kamran.taghavi@paliz.ir",
        "phone": "09121119003",
        "department": "مشارکت",
        "jobTitle": "مشاور مشارکت",
        "specialty": "زمین و مشارکت در ساخت",
    },
)

SALE_PRICE = 12_400_000_000  # سعادت‌آباد
RENT_MORTGAGE = 1_200_000_000
RENT_AMOUNT = 22_000_000
RENT_MONTHS = 12
RENT_VOLUME = RENT_MORTGAGE + RENT_AMOUNT * RENT_MONTHS  # 1.464b
PART_PRICE = 8_000_000_000
DELETED_SALE_PRICE = 7_800_000_000


# ---------------------------------------------------------------------------
# Env / Mongo
# ---------------------------------------------------------------------------

def _parse_env_file(path: Path) -> dict[str, str]:
    out: dict[str, str] = {}
    if not path.is_file():
        return out
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, val = line.partition("=")
        key = key.strip()
        val = val.strip().strip("'").strip('"')
        if key:
            out[key] = val
    return out


def load_mongo_config() -> tuple[str, str]:
    merged: dict[str, str] = {}
    for path in (
        BACKEND / ".env",
        REPO / ".env",
        BACKEND / ".env.example",
        REPO / ".env.production.example",
    ):
        parsed = _parse_env_file(path)
        for k in ("MONGO_URI", "MONGO_DATABASE"):
            if k in parsed and k not in merged:
                merged[k] = parsed[k]
    uri = os.environ.get("MONGO_URI") or merged.get("MONGO_URI") or "mongodb://localhost:27017"
    db_name = os.environ.get("MONGO_DATABASE") or merged.get("MONGO_DATABASE") or "amlak"
    if "mongo:" in uri and "localhost" not in uri:
        # docker-compose service hostname is only valid inside the compose network
        uri = uri.replace("mongo:", "localhost:", 1)
    return uri, db_name


def connect(uri: str):
    client = MongoClient(uri, serverSelectionTimeoutMS=4000, tz_aware=True)
    client.admin.command("ping")
    return client


def ensure_mongo(uri: str):
    try:
        return connect(uri)
    except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as first:
        print(f"Mongo not reachable at {uri} ({first}). Starting Backend docker compose …")
        import subprocess

        subprocess.check_call(
            ["docker", "compose", "up", "-d", "mongo"],
            cwd=str(BACKEND),
        )
        last = first
        for _ in range(20):
            try:
                return connect(uri)
            except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as err:
                last = err
                import time

                time.sleep(1.5)
        raise SystemExit(f"Mongo still unreachable after docker compose: {last}")


# ---------------------------------------------------------------------------
# Jalali month + business hours (mirrors Backend/pkg/jalali + pkg/bizhours)
# ---------------------------------------------------------------------------

def _div(a: int, b: int) -> int:
    return a // b


def gregorian_to_jalali(gy: int, gm: int, gd: int) -> tuple[int, int, int]:
    gdm = (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
    gy2 = gy + 1 if gm > 2 else gy
    days = 355666 + (365 * gy) + _div(gy2 + 3, 4) - _div(gy2 + 99, 100) + _div(gy2 + 399, 400) + gd + gdm[gm - 1]
    jy = -1595 + (33 * _div(days, 12053))
    days %= 12053
    jy += 4 * _div(days, 1461)
    days %= 1461
    if days > 365:
        jy += _div(days - 1, 365)
        days = (days - 1) % 365
    if days < 186:
        jm = 1 + _div(days, 31)
        jd = 1 + (days % 31)
    else:
        jm = 7 + _div(days - 186, 30)
        jd = 1 + ((days - 186) % 30)
    return jy, jm, jd


def jalali_to_gregorian(jy: int, jm: int, jd: int) -> tuple[int, int, int]:
    jy += 1595
    days = -355668 + (365 * jy) + (_div(jy, 33) * 8) + _div((jy % 33) + 3, 4) + jd
    if jm < 7:
        days += (jm - 1) * 31
    else:
        days += (jm - 7) * 30 + 186
    gy = 400 * _div(days, 146097)
    days %= 146097
    if days > 36524:
        days -= 1
        gy += 100 * _div(days, 36524)
        days %= 36524
        if days >= 365:
            days += 1
    gy += 4 * _div(days, 1461)
    days %= 1461
    if days > 365:
        gy += _div(days - 1, 365)
        days = (days - 1) % 365
    gd = days + 1
    leap = 29 if (gy % 4 == 0 and gy % 100 != 0) or (gy % 400 == 0) else 28
    sal = (0, 31, leap, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
    gm = 0
    while gm < 13 and gd > sal[gm]:
        gd -= sal[gm]
        gm += 1
    return gy, gm, gd


def jalali_date(jy: int, jm: int, jd: int) -> datetime:
    gy, gm, gd = jalali_to_gregorian(jy, jm, jd)
    return datetime(gy, gm, gd, 0, 0, 0, tzinfo=TEHRAN)


def current_jalali_month(now: datetime) -> tuple[datetime, datetime, tuple[int, int, int]]:
    local = now.astimezone(TEHRAN)
    jy, jm, jd = gregorian_to_jalali(local.year, local.month, local.day)
    start = jalali_date(jy, jm, 1)
    njm, njy = jm + 1, jy
    if njm > 12:
        njm, njy = 1, jy + 1
    nxt = jalali_date(njy, njm, 1)
    end = nxt - timedelta(microseconds=1)
    return start, end, (jy, jm, jd)


def first_weekday(start: datetime, weekday: int) -> datetime:
    """weekday: Mon=0 … Sun=6 (datetime.weekday)."""
    d = start.astimezone(TEHRAN).replace(hour=0, minute=0, second=0, microsecond=0)
    while d.weekday() != weekday:
        d += timedelta(days=1)
    return d


def tehran(day: datetime, hour: int, minute: int = 0) -> datetime:
    local = day.astimezone(TEHRAN)
    return datetime(local.year, local.month, local.day, hour, minute, tzinfo=TEHRAN)


def utc(dt: datetime) -> datetime:
    return dt.astimezone(UTC)


def as_aware(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


def working_duration(start: datetime, end: datetime) -> timedelta:
    start = as_aware(start).astimezone(TEHRAN)
    end = as_aware(end).astimezone(TEHRAN)
    if end <= start:
        return timedelta(0)
    total = timedelta(0)
    day = start.replace(hour=0, minute=0, second=0, microsecond=0)
    last = end.replace(hour=0, minute=0, second=0, microsecond=0)
    while day <= last:
        if day.weekday() != 4:  # Friday off
            win_s = day.replace(hour=9, minute=0)
            win_e = day.replace(hour=18, minute=0)
            seg_s = max(start, win_s)
            seg_e = min(end, win_e)
            if seg_e > seg_s:
                total += seg_e - seg_s
        day += timedelta(days=1)
    return total


def first_reply_on_time(created: datetime, contacted: datetime) -> bool:
    return working_duration(created, contacted) <= timedelta(hours=2)


def calendar_days(a: datetime, b: datetime) -> float:
    aa = as_aware(a).astimezone(TEHRAN).replace(hour=0, minute=0, second=0, microsecond=0)
    bb = as_aware(b).astimezone(TEHRAN).replace(hour=0, minute=0, second=0, microsecond=0)
    return (bb - aa).total_seconds() / 86400


def median(values: list[float]) -> float:
    if not values:
        return 0.0
    cp = sorted(values)
    n = len(cp)
    if n % 2 == 1:
        return cp[n // 2]
    return (cp[n // 2 - 1] + cp[n // 2]) / 2


def public_id() -> str:
    return secrets.token_hex(16)


def oid() -> ObjectId:
    return ObjectId()


def hash_password(password: str) -> str:
    try:
        import bcrypt
    except ImportError:
        import subprocess

        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "--break-system-packages", "bcrypt"]
        )
        import bcrypt
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=10)).decode()


# ---------------------------------------------------------------------------
# Documents
# ---------------------------------------------------------------------------

def hist(rows: list[tuple[str, datetime, str]]) -> list[dict]:
    return [
        {"stage": stage, "enteredAt": utc(at), "changedBy": by, "estimated": False}
        for stage, at, by in rows
    ]


def customer_doc(*, pid: str, name: str, mobile: str, phone: str, national: str,
                 roles: list[str], consultant_id: str, notes: str, tags: list[str],
                 created: datetime) -> dict:
    now = utc(created)
    return {
        "_id": ObjectId(),
        "publicId": pid,
        "name": name,
        "phone": phone,
        "mobile": mobile,
        "email": "",
        "nationalCode": national,
        "roles": roles,
        "notes": notes,
        "assignedConsultantId": consultant_id,
        "tags": tags,
        "isActive": True,
        "createdAt": now,
        "updatedAt": now,
    }


def property_doc(*, pid: str, code: str, title: str, district: str, street: str,
                 area: float, price: float, mortgage: float, rent: float,
                 ptype: str, deal_type: str, status: str, owner_id: str,
                 owner_name: str, owner_mobile: str, consultant_id: str,
                 created: datetime, rooms: int = 2, floor: int = 3,
                 description: str = "", lat: float = 35.78, lng: float = 51.37) -> dict:
    now = utc(created)
    return {
        "_id": ObjectId(),
        "publicId": pid,
        "code": code,
        "title": title,
        "address": f"تهران، {district}، {street}",
        "city": "تهران",
        "district": district,
        "area": area,
        "price": price,
        "mortgage": mortgage,
        "rent": rent,
        "propertyType": ptype,
        "rooms": rooms,
        "floor": floor,
        "parking": True,
        "elevator": True,
        "warehouse": True,
        "images": [],
        "coordinates": {"lat": lat, "lng": lng},
        "status": status,
        "ownerCustomerId": owner_id,
        "consultantId": consultant_id,
        "description": description,
        "dealType": deal_type,
        "usageType": "RESIDENTIAL" if ptype != "LAND" else "RESIDENTIAL",
        "province": "تهران",
        "street": street,
        "alley": "کوچه گلستان",
        "plaque": "۱۲",
        "unitNumber": "۳",
        "buildingFloors": 6,
        "unitsPerFloor": "۲",
        "buildingAge": "1401",
        "fullAddress": f"تهران، {district}، {street}",
        "pricePerMeter": int(price / area) if price and area else 0,
        # SALE/PRE_SALE with a known price must stay non-negotiable so later API
        # edits cannot clear price to 0 while skipping requirePositive.
        "priceNegotiable": False if (deal_type in ("SALE", "PRE_SALE", "PARTICIPATION") and price > 0) else True,
        "paymentCash": True,
        "paymentInstallment": False,
        "paymentBarter": False,
        "priceNotes": "[KPI] قیمت سناریوی گزارش",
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
        "ownerName": owner_name,
        "ownerMobile": owner_mobile,
        "introductionMethod": "PHONE",
        "hideOwnerPhone": False,
        "fileOwnership": "AGENCY",
        "fileScope": "",
        "publishNationalNetwork": False,
        "isConfidential": False,
        "followerIds": [],
        "privateNotes": "[KPI] فایل سناریوی شاخص‌ها",
        "publicNotes": description,
        "coverImageIndex": 0,
        "createdAt": now,
        "updatedAt": now,
    }


def lead_doc(*, lid: ObjectId, customer_id: str, intent: str, stage: str, source: str,
             consultant_id: str, notes: str, created: datetime, updated: datetime,
             areas: list[str], budget_min: float | None, budget_max: float | None,
             history: list[dict], first_contact: datetime | None,
             first_visit: datetime | None, converted_deal_id: str = "",
             closed_at: datetime | None = None, stage_changed: datetime | None = None,
             mortgage_max: float | None = None, rent_max: float | None = None) -> dict:
    doc: dict = {
        "_id": lid,
        "customerId": customer_id,
        "intent": intent,
        "stage": stage,
        "source": source,
        "propertyTypes": ["APARTMENT"],
        "preferredAreas": areas,
        "notes": notes,
        "assignedConsultantId": consultant_id,
        "matchedPropertyIds": [],
        "createdAt": utc(created),
        "updatedAt": utc(updated),
        "stageHistory": history,
    }
    if budget_min is not None:
        doc["budgetMin"] = budget_min
    if budget_max is not None:
        doc["budgetMax"] = budget_max
    if mortgage_max is not None:
        doc["mortgageMax"] = mortgage_max
    if rent_max is not None:
        doc["rentMax"] = rent_max
    if first_contact is not None:
        doc["firstEffectiveContactAt"] = utc(first_contact)
    if first_visit is not None:
        doc["firstVisitAt"] = utc(first_visit)
    if converted_deal_id:
        doc["convertedDealId"] = converted_deal_id
    if closed_at is not None:
        doc["closedAt"] = utc(closed_at)
    if stage_changed is not None:
        doc["stageChangedAt"] = utc(stage_changed)
    return doc


def activity_doc(*, customer_id: str, consultant_id: str, typ: str, title: str,
                 description: str, status: str, scheduled: datetime, created: datetime,
                 lead_id: str = "", outcome: str = "", outcome_note: str = "",
                 completed: datetime | None = None) -> dict:
    doc: dict = {
        "_id": ObjectId(),
        "customerId": customer_id,
        "type": typ,
        "title": title,
        "description": description,
        "status": status,
        "scheduledAt": utc(scheduled),
        "consultantId": consultant_id,
        "requireSuperAdmin": False,
        "durationMin": 30,
        "createdAt": utc(created),
        "updatedAt": utc(completed or created),
    }
    if lead_id:
        doc["leadId"] = lead_id
    if outcome:
        doc["outcome"] = outcome
    if outcome_note:
        doc["outcomeNote"] = outcome_note
    if completed is not None:
        doc["completedAt"] = utc(completed)
    return doc


def deal_doc(*, did: ObjectId, code: str, title: str, typ: str, status: str,
             consultant_id: str, created_by: str, created: datetime,
             parties: list[dict], notes: str, property_id: str = "",
             lead_id: str = "", financials: dict | None = None,
             closed_at: datetime | None = None, agreed_at: datetime | None = None,
             deleted_at: datetime | None = None, deleted_by: str = "",
             deleted_by_name: str = "") -> dict:
    now = utc(closed_at or created)
    doc: dict = {
        "_id": did,
        "code": code,
        "title": title,
        "type": typ,
        "status": status,
        "statusChangedAt": now,
        "primaryConsultantId": consultant_id,
        "collaboratorIds": [],
        "parties": parties,
        "financials": financials or {"currency": "IRR"},
        "commission": {"settlementStatus": "UNSETTLED"},
        "contract": {"status": "SIGNED" if status == "CLOSED" else "NONE", "kind": ""},
        "documents": [],
        "notes": notes,
        "createdBy": created_by,
        "createdAt": utc(created),
        "updatedAt": now,
    }
    if property_id:
        doc["propertyId"] = property_id
    if lead_id:
        doc["leadId"] = lead_id
    if closed_at is not None:
        doc["closedAt"] = utc(closed_at)
    if agreed_at is not None:
        doc["agreedAt"] = utc(agreed_at)
    if deleted_at is not None:
        doc["deletedAt"] = utc(deleted_at)
        doc["deletedBy"] = deleted_by
        doc["deletedByName"] = deleted_by_name
        doc["deletedByRole"] = "SUPER_ADMIN"
        doc["statusAtDelete"] = status
    return doc


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

def ensure_consultants(users_col) -> tuple[list[dict], list[dict], list[dict]]:
    """Return (strong, mid, light) consultant docs. Create if fewer than 2 exist."""
    existing = list(users_col.find({"role": "CONSULTANT", "isActive": True}))
    created: list[dict] = []
    reused: list[dict] = []

    def uid(doc: dict) -> str:
        return doc.get("publicId") or ""

    if len(existing) >= 2:
        # Prefer already-present demo consultants; do not rename or touch rating/deals.
        existing.sort(key=lambda d: (d.get("email") or "", d.get("name") or ""))
        picked = existing[:3] if len(existing) >= 3 else existing[:2]
        if len(picked) == 2:
            # Duplicate the second slot so call sites always have 3 handles;
            # mid and light share one person only when a third consultant is missing.
            picked = [picked[0], picked[1], picked[1]]
        reused = [d for d in picked if d]
        print("Reusing existing consultants (rating/deals untouched):")
        seen = set()
        for d in picked:
            key = uid(d)
            if key in seen:
                continue
            seen.add(key)
            print(f"  {d.get('name')}  <{d.get('email')}>  id={key}")
        return picked[0], picked[1], picked[2]

    now = datetime.now(UTC)
    need = 3 - len(existing)
    built = list(existing)
    for spec in NEW_CONSULTANT_SPEC:
        if len(built) >= 3:
            break
        if any((d.get("email") or "").lower() == spec["email"] for d in built):
            continue
        if need <= 0 and built:
            break
        doc = {
            "_id": ObjectId(),
            "publicId": public_id(),
            "name": spec["name"],
            "email": spec["email"],
            "passwordHash": hash_password(CONSULTANT_PASSWORD),
            "phone": spec["phone"],
            "role": "CONSULTANT",
            "avatar": "",
            "department": spec["department"],
            "isActive": True,
            "showOnWebsite": False,
            "jobTitle": spec["jobTitle"],
            "specialty": spec["specialty"],
            "experience": "",
            "languages": ["فارسی"],
            "twoFactorEnabled": False,
            "securityEmailAlerts": True,
            "createdAt": now,
            "updatedAt": now,
            # rating / deals intentionally omitted (landing marketing fields)
        }
        users_col.insert_one(doc)
        created.append(doc)
        built.append(doc)
        print(f"Created consultant {spec['name']}  <{spec['email']}>  password={CONSULTANT_PASSWORD}")
        need -= 1

    if len(built) < 2:
        raise SystemExit("Need at least 2 consultants after seed")
    if len(built) == 2:
        built.append(built[1])
    return built[0], built[1], built[2]


def admin_info(users_col) -> dict | None:
    doc = users_col.find_one({"role": "SUPER_ADMIN", "isActive": True})
    if doc:
        return doc
    return users_col.find_one({"role": "SUPER_ADMIN"})


# ---------------------------------------------------------------------------
# Seed
# ---------------------------------------------------------------------------

def purge(db) -> dict[str, int]:
    counts: dict[str, int] = {}
    for name in PURGE_COLLECTIONS:
        col = db[name]
        before = col.count_documents({})
        col.delete_many({})
        counts[name] = before
        print(f"  purged {name}: {before}")
    return counts


def seed(db, strong: dict, mid: dict, light: dict, admin: dict | None) -> dict:
    now = datetime.now(TEHRAN)
    month_from, month_to, (jy, jm, jd) = current_jalali_month(now)
    print(f"Jalali month {jy}/{jm:02d} (today {jy}/{jm:02d}/{jd:02d})  "
          f"{month_from.isoformat()} → {month_to.isoformat()}")

    a = strong.get("publicId")
    b = mid.get("publicId")
    c = light.get("publicId")
    admin_id = (admin or {}).get("publicId") or a
    admin_name = (admin or {}).get("name") or "SUPER_ADMIN"

    # Weekday anchors inside this Jalali month (Sat=5, Thu=3, Mon=0)
    thu = first_weekday(month_from, 3)
    sat = first_weekday(month_from, 5)
    mon = sat + timedelta(days=2)
    # A later weekday for closed/lost timelines that stays inside the month
    later = min(sat + timedelta(days=5), month_to.astimezone(TEHRAN) - timedelta(days=1))
    midmonth = min(sat + timedelta(days=8), month_to.astimezone(TEHRAN) - timedelta(days=1))

    # --- IDs ---
    cust = {k: public_id() for k in (
        "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9",
        "c10", "c11", "c12", "c13", "c14", "c15", "c16",
    )}
    prop = {k: public_id() for k in (
        "sale", "rent", "part", "deleted", "avail_a", "avail_a2", "draft", "visit_orphan",
    )}
    leads = {k: oid() for k in (
        "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s9", "s10", "s11", "s12",
    )}
    deals = {k: oid() for k in ("sale", "rent", "part", "deleted")}

    # Concrete clocks
    s1_created = tehran(sat, 10, 0)
    s1_contact = tehran(sat, 10, 40)

    s2_created = tehran(thu, 17, 50)
    s2_contact = tehran(sat, 10, 10)

    s3_created = tehran(sat, 10, 0)
    s3_contact = tehran(mon, 10, 0)

    s4_created = tehran(sat, 11, 0)
    s4_na1 = tehran(sat, 11, 25)
    s4_na2 = tehran(sat, 14, 5)
    s4_contact = tehran(sat, 15, 0)

    s5_created = tehran(sat, 12, 0)

    s6_created = tehran(sat, 9, 30)
    s6_contact = tehran(sat, 10, 0)
    s6_interested = tehran(sat, 16, 0)
    s6_nego = tehran(mon, 11, 0)
    s6_visit = tehran(mon, 15, 30)
    s6_agreed = tehran(later, 12, 0)
    s6_closed = tehran(later, 17, 0)

    s7_created = tehran(sat, 13, 0)
    s7_contact = tehran(sat, 13, 40)
    s7_nego = tehran(sat, 14, 10)

    s9_created = tehran(thu, 10, 0)
    s9_contact = tehran(thu, 10, 35)
    s9_interested = tehran(thu, 15, 0)
    s9_nego = tehran(sat, 11, 30)
    s9_visit = tehran(sat, 16, 0)
    s9_agreed = tehran(mon, 12, 0)
    s9_closed = tehran(mon, 16, 30)

    s10_created = tehran(sat, 9, 15)
    s10_contact = tehran(sat, 12, 30)  # ~3.25h → late first reply
    s10_nego = tehran(mon, 10, 0)
    s10_closed = tehran(later, 11, 0)

    s11_created = tehran(thu, 11, 0)
    s11_contact = tehran(thu, 16, 30)  # 5.5h → late
    s11_interested = tehran(sat, 10, 0)
    s11_nego = tehran(sat, 12, 0)
    s11_visit = tehran(sat, 14, 0)
    s11_closed = tehran(mon, 11, 0)
    s11_deleted = tehran(mon, 18, 0)

    s12_created = tehran(sat, 9, 45)
    s12_contact = tehran(sat, 13, 0)  # 3.25h → late
    s12_interested = tehran(sat, 16, 30)
    s12_nego = tehran(mon, 10, 30)
    s12_visit = tehran(mon, 14, 0)
    s12_lost = tehran(later, 10, 0)

    s13_sched = tehran(mon, 11, 0)
    s13_done = tehran(mon, 13, 20)  # late follow-up

    s15_sched = tehran(sat, 17, 0)
    s15_done = tehran(sat, 16, 40)  # on-time CALL

    s8_sched = tehran(mon, 16, 0)
    s8_done = tehran(mon, 15, 50)

    customers = [
        customer_doc(pid=cust["c1"], name="[KPI] علی رضایی", mobile="09123009001",
                     phone="02122009001", national="0012349001", roles=["BUYER"],
                     consultant_id=a, notes="[KPI] S1 پاسخ به‌موقع شنبه",
                     tags=["[KPI]", "خریدار"], created=s1_created),
        customer_doc(pid=cust["c2"], name="[KPI] مریم کاظمی", mobile="09123009002",
                     phone="02122009002", national="0012349002", roles=["BUYER"],
                     consultant_id=a, notes="[KPI] S2 تماس مؤثر از پنجشنبه به شنبه",
                     tags=["[KPI]"], created=s2_created),
        customer_doc(pid=cust["c3"], name="[KPI] حسین محمدی", mobile="09123009003",
                     phone="02122009003", national="0012349003", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S3 پاسخ دیرهنگام دوشنبه",
                     tags=["[KPI]"], created=s3_created),
        customer_doc(pid=cust["c4"], name="[KPI] زهرا موسوی", mobile="09123009004",
                     phone="02122009004", national="0012349004", roles=["BUYER"],
                     consultant_id=a, notes="[KPI] S4 چند بی‌پاسخ سپس وصل",
                     tags=["[KPI]"], created=s4_created),
        customer_doc(pid=cust["c5"], name="[KPI] پیمان اکبری", mobile="09123009005",
                     phone="02122009005", national="0012349005", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S5 بدون تماس مؤثر",
                     tags=["[KPI]"], created=s5_created),
        customer_doc(pid=cust["c6"], name="[KPI] نرگس حسینی", mobile="09123009006",
                     phone="02122009006", national="0012349006", roles=["BUYER"],
                     consultant_id=a, notes="[KPI] S6 خریدار مسیر کامل فروش",
                     tags=["[KPI]", "نقد"], created=s6_created),
        customer_doc(pid=cust["c7"], name="[KPI] رضا کریمی", mobile="09123009007",
                     phone="02122009007", national="0012349007", roles=["SELLER"],
                     consultant_id=a, notes="[KPI] S6 مالک سعادت‌آباد",
                     tags=["[KPI]", "مالک"], created=s6_created),
        customer_doc(pid=cust["c8"], name="[KPI] لیلا مرادی", mobile="09123009008",
                     phone="02122009008", national="0012349008", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S7 پرش NEW→NEGOTIATION",
                     tags=["[KPI]"], created=s7_created),
        customer_doc(pid=cust["c9"], name="[KPI] سارا احمدی", mobile="09123009009",
                     phone="02122009009", national="0012349009", roles=["TENANT"],
                     consultant_id=a, notes="[KPI] S9 مستأجر الهیه",
                     tags=["[KPI]", "اجاره"], created=s9_created),
        customer_doc(pid=cust["c10"], name="[KPI] امیر جعفری", mobile="09123009010",
                     phone="02122009010", national="0012349010", roles=["LANDLORD"],
                     consultant_id=a, notes="[KPI] S9 موجر الهیه",
                     tags=["[KPI]"], created=s9_created),
        customer_doc(pid=cust["c11"], name="[KPI] مهدی شریفی", mobile="09123009011",
                     phone="02122009011", national="0012349011", roles=["PARTICIPATION_PARTNER"],
                     consultant_id=c, notes="[KPI] S10 شریک ساخت تهرانپارس",
                     tags=["[KPI]", "مشارکت"], created=s10_created),
        customer_doc(pid=cust["c12"], name="[KPI] فاطمه نوری", mobile="09123009012",
                     phone="02122009012", national="0012349012", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S11 معامله حذف‌شده",
                     tags=["[KPI]"], created=s11_created),
        customer_doc(pid=cust["c13"], name="[KPI] بهرام صادقی", mobile="09123009013",
                     phone="02122009013", national="0012349013", roles=["SELLER"],
                     consultant_id=b, notes="[KPI] S11 مالک معامله حذف‌شده",
                     tags=["[KPI]"], created=s11_created),
        customer_doc(pid=cust["c14"], name="[KPI] کیان تیراژی", mobile="09123009014",
                     phone="02122009014", national="0012349014", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S12 از دست رفته بعد از مذاکره",
                     tags=["[KPI]"], created=s12_created),
        customer_doc(pid=cust["c15"], name="[KPI] کامبیز یوسفی", mobile="09123009015",
                     phone="02122009015", national="0012349015", roles=["SELLER"],
                     consultant_id=a, notes="[KPI] مالک فایل‌های ثبت‌شده",
                     tags=["[KPI]"], created=tehran(sat, 9, 0)),
        customer_doc(pid=cust["c16"], name="[KPI] هنگامه راد", mobile="09123009016",
                     phone="02122009016", national="0012349016", roles=["BUYER"],
                     consultant_id=b, notes="[KPI] S8 بازدید بدون leadId",
                     tags=["[KPI]"], created=s8_done),
    ]

    properties = [
        property_doc(
            pid=prop["sale"], code="[KPI]-P01", title="[KPI] آپارتمان ۱۲۰ متری سعادت‌آباد",
            district="سعادت‌آباد", street="خیابان سرو شرقی", area=120,
            price=SALE_PRICE, mortgage=0, rent=0, ptype="APARTMENT", deal_type="SALE",
            status="SOLD", owner_id=cust["c7"], owner_name="[KPI] رضا کریمی",
            owner_mobile="09123009007", consultant_id=a, created=s6_created,
            rooms=3, floor=5, description="[KPI] فایل فروش بسته‌شده سعادت‌آباد",
            lat=35.7805, lng=51.3752,
        ),
        property_doc(
            pid=prop["rent"], code="[KPI]-P02", title="[KPI] آپارتمان ۹۵ متری اجاره‌ای الهیه",
            district="الهیه", street="خیابان فرشته", area=95,
            price=0, mortgage=RENT_MORTGAGE, rent=RENT_AMOUNT, ptype="APARTMENT",
            deal_type="RENT", status="RENTED", owner_id=cust["c10"],
            owner_name="[KPI] امیر جعفری", owner_mobile="09123009010",
            consultant_id=a, created=s9_created, rooms=2, floor=6,
            description="[KPI] فایل رهن‌اجاره بسته‌شده الهیه",
            lat=35.7972, lng=51.4241,
        ),
        property_doc(
            pid=prop["part"], code="[KPI]-P03", title="[KPI] زمین ۲۲۰ متری مشارکت تهرانپارس",
            district="تهرانپارس", street="خیابان ۱۹۶ غربی", area=220,
            price=PART_PRICE, mortgage=0, rent=0, ptype="LAND", deal_type="PARTICIPATION",
            status="AVAILABLE", owner_id=cust["c11"], owner_name="[KPI] مهدی شریفی",
            owner_mobile="09123009011", consultant_id=c, created=s10_created,
            rooms=0, floor=0, description="[KPI] مشارکت — حجم جدا از فروش",
            lat=35.7412, lng=51.5355,
        ),
        property_doc(
            pid=prop["deleted"], code="[KPI]-P04", title="[KPI] آپارتمان یوسف‌آباد (معامله حذف‌شده)",
            district="یوسف‌آباد", street="خیابان ابن‌سینا", area=90,
            price=DELETED_SALE_PRICE, mortgage=0, rent=0, ptype="APARTMENT",
            deal_type="SALE", status="AVAILABLE", owner_id=cust["c13"],
            owner_name="[KPI] بهرام صادقی", owner_mobile="09123009013",
            consultant_id=b, created=s11_created, rooms=2, floor=2,
            description="[KPI] فایل معامله نرم‌حذف‌شده",
            lat=35.7288, lng=51.4051,
        ),
        property_doc(
            pid=prop["avail_a"], code="[KPI]-P05", title="[KPI] آپارتمان ۱۱۰ متری شهرک غرب",
            district="شهرک غرب", street="فاز ۴ ایراندخت", area=110,
            price=9_800_000_000, mortgage=0, rent=0, ptype="APARTMENT",
            deal_type="SALE", status="AVAILABLE", owner_id=cust["c15"],
            owner_name="[KPI] کامبیز یوسفی", owner_mobile="09123009015",
            consultant_id=a, created=tehran(sat, 9, 10), rooms=2, floor=3,
            description="[KPI] S14 فایل عادی AVAILABLE — در propertiesRegistered هست",
            lat=35.7578, lng=51.3759,
        ),
        property_doc(
            pid=prop["avail_a2"], code="[KPI]-P06", title="[KPI] آپارتمان پونک نوساز",
            district="پونک", street="سردار جنگل", area=115,
            price=9_000_000_000, mortgage=0, rent=0, ptype="APARTMENT",
            deal_type="SALE", status="AVAILABLE", owner_id=cust["c15"],
            owner_name="[KPI] کامبیز یوسفی", owner_mobile="09123009015",
            consultant_id=a, created=tehran(mon, 9, 20), rooms=3, floor=8,
            description="[KPI] فایل دوم مشاور قوی‌تر",
            lat=35.7621, lng=51.3348,
        ),
        property_doc(
            pid=prop["draft"], code="[KPI]-P07", title="[KPI] پیش‌نویس ویلا نیاوران",
            district="نیاوران", street="خیابان یاسر", area=350,
            price=28_000_000_000, mortgage=0, rent=0, ptype="VILLA",
            deal_type="SALE", status="DRAFT", owner_id=cust["c15"],
            owner_name="[KPI] کامبیز یوسفی", owner_mobile="09123009015",
            consultant_id=b, created=tehran(sat, 18, 0), rooms=5, floor=2,
            description="[KPI] S14 DRAFT — از propertiesRegistered خارج است",
            lat=35.8168, lng=51.4702,
        ),
        property_doc(
            pid=prop["visit_orphan"], code="[KPI]-P08", title="[KPI] واحد ونک بازدید بدون لید",
            district="ونک", street="خیابان برزیل", area=75,
            price=6_200_000_000, mortgage=0, rent=0, ptype="APARTMENT",
            deal_type="SALE", status="AVAILABLE", owner_id=cust["c15"],
            owner_name="[KPI] کامبیز یوسفی", owner_mobile="09123009015",
            consultant_id=b, created=tehran(mon, 9, 0), rooms=2, floor=4,
            description="[KPI] S8 بازدید VISIT_DONE بدون leadId",
            lat=35.7570, lng=51.4105,
        ),
    ]

    def hid(lid: ObjectId) -> str:
        return str(lid)

    lead_rows = [
        # 1 on-time Sat +40min
        lead_doc(
            lid=leads["s1"], customer_id=cust["c1"], intent="BUY", stage="CONTACTED",
            source="PHONE", consultant_id=a,
            notes="[KPI] S1 شنبه ۱۰:۰۰ → CONNECTED +۴۰دقیقه (به‌موقع)",
            created=s1_created, updated=s1_contact, areas=["سعادت‌آباد"],
            budget_min=8_000_000_000, budget_max=14_000_000_000,
            history=hist([("NEW", s1_created, a), ("CONTACTED", s1_contact, a)]),
            first_contact=s1_contact, first_visit=None, stage_changed=s1_contact,
        ),
        # 2 on-time via business hours
        lead_doc(
            lid=leads["s2"], customer_id=cust["c2"], intent="BUY", stage="CONTACTED",
            source="PHONE", consultant_id=a,
            notes="[KPI] S2 پنجشنبه ۱۷:۵۰ → شنبه ۱۰:۱۰ (به‌موقع با ساعت کاری)",
            created=s2_created, updated=s2_contact, areas=["شهرک غرب"],
            budget_min=7_000_000_000, budget_max=11_000_000_000,
            history=hist([("NEW", s2_created, a), ("CONTACTED", s2_contact, a)]),
            first_contact=s2_contact, first_visit=None, stage_changed=s2_contact,
        ),
        # 3 late Monday
        lead_doc(
            lid=leads["s3"], customer_id=cust["c3"], intent="BUY", stage="CONTACTED",
            source="ONLINE", consultant_id=b,
            notes="[KPI] S3 شنبه ۱۰:۰۰ → اولین CONNECTED دوشنبه (دیر)",
            created=s3_created, updated=s3_contact, areas=["یوسف‌آباد"],
            budget_min=5_000_000_000, budget_max=8_000_000_000,
            history=hist([("NEW", s3_created, b), ("CONTACTED", s3_contact, b)]),
            first_contact=s3_contact, first_visit=None, stage_changed=s3_contact,
        ),
        # 4 NO_ANSWER then CONNECTED
        lead_doc(
            lid=leads["s4"], customer_id=cust["c4"], intent="BUY", stage="CONTACTED",
            source="PHONE", consultant_id=a,
            notes="[KPI] S4 چند NO_ANSWER سپس CONNECTED؛ مؤثر = زمان وصل",
            created=s4_created, updated=s4_contact, areas=["پونک"],
            budget_min=6_000_000_000, budget_max=9_000_000_000,
            history=hist([("NEW", s4_created, a), ("CONTACTED", s4_contact, a)]),
            first_contact=s4_contact, first_visit=None, stage_changed=s4_contact,
        ),
        # 5 no effective contact
        lead_doc(
            lid=leads["s5"], customer_id=cust["c5"], intent="BUY", stage="NEW",
            source="ONLINE", consultant_id=b,
            notes="[KPI] S5 بدون تماس مؤثر — از میانه/سهم به‌موقع خارج",
            created=s5_created, updated=s5_created, areas=["ونک"],
            budget_min=4_000_000_000, budget_max=6_000_000_000,
            history=hist([("NEW", s5_created, b)]),
            first_contact=None, first_visit=None,
        ),
        # 6 full path sale
        lead_doc(
            lid=leads["s6"], customer_id=cust["c6"], intent="BUY", stage="CLOSED",
            source="REFERRAL", consultant_id=a,
            notes="[KPI] S6 مسیر کامل NEW→…→CLOSED فروش سعادت‌آباد",
            created=s6_created, updated=s6_closed, areas=["سعادت‌آباد", "شهرک غرب"],
            budget_min=10_000_000_000, budget_max=14_000_000_000,
            history=hist([
                ("NEW", s6_created, a),
                ("CONTACTED", s6_contact, a),
                ("INTERESTED", s6_interested, a),
                ("NEGOTIATION", s6_nego, a),
                ("CLOSED", s6_closed, a),
            ]),
            first_contact=s6_contact, first_visit=s6_visit,
            converted_deal_id=str(deals["sale"]), closed_at=s6_closed,
            stage_changed=s6_closed,
        ),
        # 7 jump NEW→NEGOTIATION
        lead_doc(
            lid=leads["s7"], customer_id=cust["c8"], intent="BUY", stage="NEGOTIATION",
            source="WALK_IN", consultant_id=b,
            notes="[KPI] S7 پرش NEW→NEGOTIATION بدون CONTACTED/INTERESTED",
            created=s7_created, updated=s7_nego, areas=["فرمانیه"],
            budget_min=15_000_000_000, budget_max=22_000_000_000,
            history=hist([("NEW", s7_created, b), ("NEGOTIATION", s7_nego, b)]),
            first_contact=s7_contact, first_visit=None, stage_changed=s7_nego,
        ),
        # 9 rent closed
        lead_doc(
            lid=leads["s9"], customer_id=cust["c9"], intent="RENT", stage="CLOSED",
            source="REFERRAL", consultant_id=a,
            notes="[KPI] S9 رهن‌اجاره بسته‌شده الهیه (رهن + اجاره×ماه)",
            created=s9_created, updated=s9_closed, areas=["الهیه", "فرشته"],
            budget_min=None, budget_max=None,
            mortgage_max=2_000_000_000, rent_max=30_000_000,
            history=hist([
                ("NEW", s9_created, a),
                ("CONTACTED", s9_contact, a),
                ("INTERESTED", s9_interested, a),
                ("NEGOTIATION", s9_nego, a),
                ("CLOSED", s9_closed, a),
            ]),
            first_contact=s9_contact, first_visit=s9_visit,
            converted_deal_id=str(deals["rent"]), closed_at=s9_closed,
            stage_changed=s9_closed,
        ),
        # 10 participation — lead stays NEGOTIATION; deal type not demand conversion
        lead_doc(
            lid=leads["s10"], customer_id=cust["c11"], intent="BUY", stage="NEGOTIATION",
            source="REFERRAL", consultant_id=c,
            notes="[KPI] S10 مشارکت تهرانپارس — وارد حجم فروش نمی‌شود",
            created=s10_created, updated=s10_nego, areas=["تهرانپارس"],
            budget_min=None, budget_max=None,
            history=hist([
                ("NEW", s10_created, c),
                ("CONTACTED", s10_contact, c),
                ("NEGOTIATION", s10_nego, c),
            ]),
            first_contact=s10_contact, first_visit=None, stage_changed=s10_nego,
        ),
        # 11 soft-deleted closed deal
        lead_doc(
            lid=leads["s11"], customer_id=cust["c12"], intent="BUY", stage="CLOSED",
            source="PHONE", consultant_id=b,
            notes="[KPI] S11 لید CLOSED با معامله نرم‌حذف — در KPI معامله نیست",
            created=s11_created, updated=s11_closed, areas=["یوسف‌آباد"],
            budget_min=6_000_000_000, budget_max=8_500_000_000,
            history=hist([
                ("NEW", s11_created, b),
                ("CONTACTED", s11_contact, b),
                ("INTERESTED", s11_interested, b),
                ("NEGOTIATION", s11_nego, b),
                ("CLOSED", s11_closed, b),
            ]),
            first_contact=s11_contact, first_visit=s11_visit,
            converted_deal_id=str(deals["deleted"]), closed_at=s11_closed,
            stage_changed=s11_closed,
        ),
        # 12 LOST after NEGOTIATION
        lead_doc(
            lid=leads["s12"], customer_id=cust["c14"], intent="BUY", stage="LOST",
            source="ONLINE", consultant_id=b,
            notes="[KPI] S12 LOST بعد از NEGOTIATION",
            created=s12_created, updated=s12_lost, areas=["ونک", "یوسف‌آباد"],
            budget_min=3_000_000_000, budget_max=4_500_000_000,
            history=hist([
                ("NEW", s12_created, b),
                ("CONTACTED", s12_contact, b),
                ("INTERESTED", s12_interested, b),
                ("NEGOTIATION", s12_nego, b),
                ("LOST", s12_lost, b),
            ]),
            first_contact=s12_contact, first_visit=s12_visit,
            closed_at=s12_lost, stage_changed=s12_lost,
        ),
    ]

    activities = [
        # S1 on-time first reply + on-time follow-up (completed ≤ scheduled)
        activity_doc(
            customer_id=cust["c1"], consultant_id=a, typ="CALL",
            title="[KPI] S1 تماس وصل شنبه +۴۰ دقیقه",
            description="[KPI] اولین تماس مؤثر به‌موقع",
            status="COMPLETED", scheduled=tehran(sat, 10, 50), created=s1_created,
            lead_id=hid(leads["s1"]), outcome="CONNECTED",
            outcome_note="[KPI] وصل شد؛ معرفی فایل سعادت‌آباد",
            completed=s1_contact,
        ),
        # S2
        activity_doc(
            customer_id=cust["c2"], consultant_id=a, typ="CALL",
            title="[KPI] S2 تماس شنبه پس از لید پنجشنبه",
            description="[KPI] ساعت کاری: ۱۰ دقیقه پنجشنبه + ۷۰ دقیقه شنبه",
            status="COMPLETED", scheduled=tehran(sat, 10, 30), created=s2_created,
            lead_id=hid(leads["s2"]), outcome="CONNECTED",
            outcome_note="[KPI] وصل شد",
            completed=s2_contact,
        ),
        # S3 late
        activity_doc(
            customer_id=cust["c3"], consultant_id=b, typ="CALL",
            title="[KPI] S3 اولین وصل دوشنبه",
            description="[KPI] دیرتر از ۲ ساعت کاری",
            status="COMPLETED", scheduled=tehran(mon, 10, 30), created=s3_created,
            lead_id=hid(leads["s3"]), outcome="CONNECTED",
            outcome_note="[KPI] بالاخره جواب داد",
            completed=s3_contact,
        ),
        # S4 NO_ANSWER ×2 then CONNECTED
        activity_doc(
            customer_id=cust["c4"], consultant_id=a, typ="CALL",
            title="[KPI] S4 تماس بی‌پاسخ ۱",
            description="[KPI] NO_ANSWER مؤثر نیست",
            status="COMPLETED", scheduled=tehran(sat, 11, 20), created=s4_created,
            lead_id=hid(leads["s4"]), outcome="NO_ANSWER",
            outcome_note="[KPI] جواب نداد",
            completed=s4_na1,
        ),
        activity_doc(
            customer_id=cust["c4"], consultant_id=a, typ="CALL",
            title="[KPI] S4 تماس بی‌پاسخ ۲",
            description="[KPI] NO_ANSWER دوم",
            status="COMPLETED", scheduled=tehran(sat, 14, 0), created=s4_created,
            lead_id=hid(leads["s4"]), outcome="NO_ANSWER",
            outcome_note="[KPI] هنوز در دسترس نبود",
            completed=s4_na2,
        ),
        activity_doc(
            customer_id=cust["c4"], consultant_id=a, typ="CALL",
            title="[KPI] S4 تماس وصل",
            description="[KPI] اولین مؤثر = همین CONNECTED",
            status="COMPLETED", scheduled=tehran(sat, 15, 15), created=s4_created,
            lead_id=hid(leads["s4"]), outcome="CONNECTED",
            outcome_note="[KPI] وصل شد",
            completed=s4_contact,
        ),
        # S5 no effective — optional NO_ANSWER only
        activity_doc(
            customer_id=cust["c5"], consultant_id=b, typ="CALL",
            title="[KPI] S5 تنها تماس بی‌پاسخ",
            description="[KPI] مؤثر نیست؛ firstEffectiveContactAt خالی می‌ماند",
            status="COMPLETED", scheduled=tehran(sat, 12, 30), created=s5_created,
            lead_id=hid(leads["s5"]), outcome="NO_ANSWER",
            outcome_note="[KPI] در دسترس نبود",
            completed=tehran(sat, 12, 20),
        ),
        # S6 path
        activity_doc(
            customer_id=cust["c6"], consultant_id=a, typ="CALL",
            title="[KPI] S6 تماس اولیه فروش",
            description="[KPI] مسیر کامل",
            status="COMPLETED", scheduled=tehran(sat, 10, 10), created=s6_created,
            lead_id=hid(leads["s6"]), outcome="CONNECTED",
            outcome_note="[KPI] علاقه‌مند به بازدید",
            completed=s6_contact,
        ),
        activity_doc(
            customer_id=cust["c6"], consultant_id=a, typ="MEETING",
            title="[KPI] S6 جلسه مذاکره",
            description="[KPI] جلسه حضوری سعادت‌آباد",
            status="COMPLETED", scheduled=tehran(mon, 11, 30), created=s6_created,
            lead_id=hid(leads["s6"]), outcome="INTERESTED",
            outcome_note="[KPI] وارد مذاکره شد",
            completed=s6_nego,
        ),
        activity_doc(
            customer_id=cust["c6"], consultant_id=a, typ="VISIT",
            title="[KPI] S6 بازدید انجام‌شده",
            description="[KPI] VISIT_DONE با leadId — در تبدیل شمرده می‌شود",
            status="COMPLETED", scheduled=tehran(mon, 16, 0), created=s6_created,
            lead_id=hid(leads["s6"]), outcome="VISIT_DONE",
            outcome_note="[KPI] بازدید واحد ۱۲۰ متری",
            completed=s6_visit,
        ),
        # S7 jump — has CONNECTED but history skips CONTACTED/INTERESTED
        activity_doc(
            customer_id=cust["c8"], consultant_id=b, typ="CALL",
            title="[KPI] S7 تماس و پرش به مذاکره",
            description="[KPI] تاریخچه فقط NEW و NEGOTIATION",
            status="COMPLETED", scheduled=tehran(sat, 14, 0), created=s7_created,
            lead_id=hid(leads["s7"]), outcome="CONNECTED",
            outcome_note="[KPI] مستقیم سر قیمت",
            completed=s7_contact,
        ),
        # S8 orphan visit — empty leadId
        activity_doc(
            customer_id=cust["c16"], consultant_id=b, typ="VISIT",
            title="[KPI] S8 بازدید بدون لید",
            description="[KPI] VISIT_DONE بدون leadId — در نرخ تبدیل لید→بازدید نیست",
            status="COMPLETED", scheduled=s8_sched, created=s8_done,
            lead_id="", outcome="VISIT_DONE",
            outcome_note="[KPI] بازدید سرزده؛ کارت قیف ساخته نشد",
            completed=s8_done,
        ),
        # S9 rent
        activity_doc(
            customer_id=cust["c9"], consultant_id=a, typ="CALL",
            title="[KPI] S9 تماس اجاره",
            description="[KPI] رهن‌اجاره الهیه",
            status="COMPLETED", scheduled=tehran(thu, 10, 45), created=s9_created,
            lead_id=hid(leads["s9"]), outcome="CONNECTED",
            outcome_note="[KPI] شرایط رهن را شنید",
            completed=s9_contact,
        ),
        activity_doc(
            customer_id=cust["c9"], consultant_id=a, typ="VISIT",
            title="[KPI] S9 بازدید اجاره",
            description="[KPI] VISIT_DONE با leadId",
            status="COMPLETED", scheduled=tehran(sat, 16, 30), created=s9_created,
            lead_id=hid(leads["s9"]), outcome="VISIT_DONE",
            outcome_note="[KPI] واحد الهیه پسندید",
            completed=s9_visit,
        ),
        # S10
        activity_doc(
            customer_id=cust["c11"], consultant_id=c, typ="CALL",
            title="[KPI] S10 تماس مشارکت",
            description="[KPI] زمین تهرانپارس",
            status="COMPLETED", scheduled=tehran(sat, 13, 0), created=s10_created,
            lead_id=hid(leads["s10"]), outcome="CONNECTED",
            outcome_note="[KPI] جلسه سهم‌الشرکه",
            completed=s10_contact,
        ),
        # S11
        activity_doc(
            customer_id=cust["c12"], consultant_id=b, typ="CALL",
            title="[KPI] S11 تماس معامله حذف‌شده",
            description="[KPI] مسیر تا CLOSED سپس معامله trash",
            status="COMPLETED", scheduled=tehran(thu, 17, 0), created=s11_created,
            lead_id=hid(leads["s11"]), outcome="CONNECTED",
            outcome_note="[KPI] وصل شد",
            completed=s11_contact,
        ),
        activity_doc(
            customer_id=cust["c12"], consultant_id=b, typ="VISIT",
            title="[KPI] S11 بازدید معامله حذف‌شده",
            description="[KPI] بازدید دارد ولی معامله KPI نمی‌شود",
            status="COMPLETED", scheduled=tehran(sat, 14, 30), created=s11_created,
            lead_id=hid(leads["s11"]), outcome="VISIT_DONE",
            outcome_note="[KPI] بازدید یوسف‌آباد",
            completed=s11_visit,
        ),
        # S12
        activity_doc(
            customer_id=cust["c14"], consultant_id=b, typ="CALL",
            title="[KPI] S12 تماس مسیر از‌دست‌رفته",
            description="[KPI] بعداً LOST",
            status="COMPLETED", scheduled=tehran(sat, 13, 20), created=s12_created,
            lead_id=hid(leads["s12"]), outcome="CONNECTED",
            outcome_note="[KPI] بودجه محدود",
            completed=s12_contact,
        ),
        activity_doc(
            customer_id=cust["c14"], consultant_id=b, typ="MEETING",
            title="[KPI] S12 جلسه مذاکره ناموفق",
            description="[KPI] بعد از مذاکره منصرف شد",
            status="COMPLETED", scheduled=tehran(later, 10, 30), created=s12_created,
            lead_id=hid(leads["s12"]), outcome="NOT_INTERESTED",
            outcome_note="[KPI] انصراف",
            completed=s12_lost,
        ),
        activity_doc(
            customer_id=cust["c14"], consultant_id=b, typ="VISIT",
            title="[KPI] S12 بازدید قبل از انصراف",
            description="[KPI] VISIT_DONE با leadId",
            status="COMPLETED", scheduled=tehran(mon, 14, 30), created=s12_created,
            lead_id=hid(leads["s12"]), outcome="VISIT_DONE",
            outcome_note="[KPI] بازدید کرد؛ بودجه نرسید",
            completed=s12_visit,
        ),
        # S13 late follow-up
        activity_doc(
            customer_id=cust["c3"], consultant_id=b, typ="CALL",
            title="[KPI] S13 پیگیری دیرتر از scheduledAt",
            description="[KPI] completedAt > scheduledAt",
            status="COMPLETED", scheduled=s13_sched, created=s3_created,
            lead_id=hid(leads["s3"]), outcome="CONNECTED",
            outcome_note="[KPI] پیگیری با تأخیر",
            completed=s13_done,
        ),
        # S15 on-time completed CALL
        activity_doc(
            customer_id=cust["c1"], consultant_id=a, typ="CALL",
            title="[KPI] S15 تماس تکمیل‌شده به‌موقع",
            description="[KPI] completedAt ≤ scheduledAt",
            status="COMPLETED", scheduled=s15_sched, created=s1_created,
            lead_id=hid(leads["s1"]), outcome="INTERESTED",
            outcome_note="[KPI] پیگیری سر وقت",
            completed=s15_done,
        ),
    ]

    deal_rows = [
        deal_doc(
            did=deals["sale"], code="[KPI]-D01", title="[KPI] فروش سعادت‌آباد — مسیر کامل",
            typ="SALE", status="CLOSED", consultant_id=a, created_by=a,
            created=s6_nego, property_id=prop["sale"], lead_id=hid(leads["s6"]),
            parties=[
                {"customerId": cust["c6"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["c7"], "role": "SELLER", "isPrimary": True},
            ],
            financials={
                "agreedPrice": float(SALE_PRICE),
                "depositAmount": 500_000_000.0,
                "paymentTerms": "[KPI] ۳۰٪ قرارداد، مانده هنگام سند",
                "currency": "IRR",
            },
            notes="[KPI] S6 معامله فروش بسته‌شده با agreedPrice",
            closed_at=s6_closed, agreed_at=s6_agreed,
        ),
        deal_doc(
            did=deals["rent"], code="[KPI]-D02", title="[KPI] رهن‌اجاره الهیه",
            typ="RENT", status="CLOSED", consultant_id=a, created_by=a,
            created=s9_nego, property_id=prop["rent"], lead_id=hid(leads["s9"]),
            parties=[
                {"customerId": cust["c9"], "role": "TENANT", "isPrimary": True},
                {"customerId": cust["c10"], "role": "LANDLORD", "isPrimary": True},
            ],
            financials={
                "mortgageAmount": float(RENT_MORTGAGE),
                "rentAmount": float(RENT_AMOUNT),
                "rentDurationMonths": RENT_MONTHS,
                "paymentTerms": "[KPI] رهن هنگام قرارداد؛ اجاره اول ماه",
                "currency": "IRR",
            },
            notes="[KPI] S9 حجم = رهن + اجاره×۱۲ — نه agreedPrice",
            closed_at=s9_closed, agreed_at=s9_agreed,
        ),
        deal_doc(
            did=deals["part"], code="[KPI]-D03", title="[KPI] مشارکت تهرانپارس",
            typ="PARTICIPATION", status="CLOSED", consultant_id=c, created_by=c,
            created=s10_nego, property_id=prop["part"], lead_id=hid(leads["s10"]),
            parties=[
                {"customerId": cust["c11"], "role": "PARTICIPATION_PARTNER", "isPrimary": True},
            ],
            financials={
                "agreedPrice": float(PART_PRICE),
                "paymentTerms": "[KPI] سهم ۵۰-۵۰",
                "currency": "IRR",
            },
            notes="[KPI] S10 مشارکت — جدا از حجم فروش",
            closed_at=s10_closed, agreed_at=s10_closed,
        ),
        deal_doc(
            did=deals["deleted"], code="[KPI]-D04", title="[KPI] فروش حذف‌شده یوسف‌آباد",
            typ="SALE", status="CLOSED", consultant_id=b, created_by=b,
            created=s11_nego, property_id=prop["deleted"], lead_id=hid(leads["s11"]),
            parties=[
                {"customerId": cust["c12"], "role": "BUYER", "isPrimary": True},
                {"customerId": cust["c13"], "role": "SELLER", "isPrimary": True},
            ],
            financials={
                "agreedPrice": float(DELETED_SALE_PRICE),
                "currency": "IRR",
            },
            notes="[KPI] S11 CLOSED با deletedAt — در KPI نمی‌آید",
            closed_at=s11_closed, agreed_at=s11_closed,
            deleted_at=s11_deleted, deleted_by=admin_id, deleted_by_name=admin_name,
        ),
    ]

    db["customers"].insert_many(customers)
    db["properties"].insert_many(properties)
    db["leads"].insert_many(lead_rows)
    db["activities"].insert_many(activities)
    db["deals"].insert_many(deal_rows)

    inserted = {
        "customers": len(customers),
        "properties": len(properties),
        "leads": len(lead_rows),
        "activities": len(activities),
        "deals": len(deal_rows),
        "sms_logs": 0,
    }
    meta = {
        "month_from": month_from,
        "month_to": month_to,
        "jalali": (jy, jm, jd),
        "strong": strong,
        "mid": mid,
        "light": light,
        "admin": admin,
        "inserted": inserted,
        "times": {
            "s1": (s1_created, s1_contact),
            "s2": (s2_created, s2_contact),
            "s3": (s3_created, s3_contact),
            "s4": (s4_created, s4_contact),
            "s6": (s6_created, s6_contact, s6_visit, s6_closed),
            "s7": (s7_created, s7_contact),
            "s9": (s9_created, s9_contact, s9_visit, s9_closed),
            "s10": (s10_created, s10_contact, s10_closed),
            "s11": (s11_created, s11_contact, s11_visit, s11_closed),
            "s12": (s12_created, s12_contact, s12_visit, s12_lost),
        },
    }
    return meta


# ---------------------------------------------------------------------------
# Expected KPI (same rules as Backend/internal/kpi)
# ---------------------------------------------------------------------------

def print_cheat_sheet(db, meta: dict) -> None:
    month_from = utc(meta["month_from"])
    month_to = utc(meta["month_to"])
    jy, jm, jd = meta["jalali"]
    strong = meta["strong"]
    mid = meta["mid"]
    light = meta["light"]
    admin = meta["admin"]

    def uname(doc: dict | None) -> str:
        if not doc:
            return "—"
        return f"{doc.get('name')}  <{doc.get('email')}>"

    def uid(doc: dict | None) -> str:
        return (doc or {}).get("publicId") or ""

    leads = list(db["leads"].find({"createdAt": {"$gte": month_from, "$lte": month_to}}))
    acts = list(db["activities"].find({
        "status": "COMPLETED",
        "completedAt": {"$gte": month_from, "$lte": month_to},
    }))
    props = list(db["properties"].find({
        "status": {"$ne": "DRAFT"},
        "createdAt": {"$gte": month_from, "$lte": month_to},
        "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}],
    }))
    closed = list(db["deals"].find({
        "status": "CLOSED",
        "closedAt": {"$gte": month_from, "$lte": month_to},
        "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}],
    }))

    # activities by type
    by_type: dict[str, int] = {}
    by_cons_act: dict[tuple[str, str], int] = {}
    for a in acts:
        by_type[a["type"]] = by_type.get(a["type"], 0) + 1
        key = (a.get("consultantId") or "", a["type"])
        by_cons_act[key] = by_cons_act.get(key, 0) + 1

    # closed volume
    def volume(d: dict) -> float:
        typ = d.get("type")
        f = d.get("financials") or {}
        if typ in ("SALE", "PRE_SALE", "PARTICIPATION"):
            return float(f.get("agreedPrice") or 0)
        if typ == "RENT":
            return float(f.get("mortgageAmount") or 0) + float(f.get("rentAmount") or 0) * float(f.get("rentDurationMonths") or 0)
        return 0.0

    by_deal_type: dict[str, dict] = {t: {"count": 0, "vol": 0.0} for t in ("SALE", "PRE_SALE", "RENT", "PARTICIPATION")}
    by_cons_deal: dict[tuple[str, str], dict] = {}
    for d in closed:
        typ = d.get("type") or ""
        vol = volume(d)
        if typ not in by_deal_type:
            by_deal_type[typ] = {"count": 0, "vol": 0.0}
        by_deal_type[typ]["count"] += 1
        by_deal_type[typ]["vol"] += vol
        ck = (d.get("primaryConsultantId") or "", typ)
        by_cons_deal.setdefault(ck, {"count": 0, "vol": 0.0})
        by_cons_deal[ck]["count"] += 1
        by_cons_deal[ck]["vol"] += vol

    sale_count = sum(by_deal_type[t]["count"] for t in ("SALE", "PRE_SALE", "RENT"))
    sale_vol = sum(by_deal_type[t]["vol"] for t in ("SALE", "PRE_SALE", "RENT"))

    # conversion / response
    closed_ids = {str(d["_id"]) for d in closed if d.get("type") in ("SALE", "PRE_SALE", "RENT")}
    delays: list[float] = []
    on_time = 0
    with_visit = 0
    with_deal = 0
    visit_to_deal = 0
    lead_days: list[float] = []
    visit_days: list[float] = []

    entered = {s: 0 for s in ("NEW", "CONTACTED", "INTERESTED", "NEGOTIATION", "CLOSED", "LOST")}
    closed_from_neg = lost_from_neg = open_from_neg = 0
    entered_neg = 0

    for l in leads:
        seen: set[str] = set()
        for e in l.get("stageHistory") or []:
            st = e.get("stage")
            if st and st not in seen:
                seen.add(st)
                if st in entered:
                    entered[st] += 1
        if "NEGOTIATION" in seen:
            entered_neg += 1
            # first terminal after first NEGOTIATION
            neg_at = None
            for e in l.get("stageHistory") or []:
                if e.get("stage") == "NEGOTIATION":
                    at = e["enteredAt"]
                    if neg_at is None or at < neg_at:
                        neg_at = at
            term = ""
            term_at = None
            for e in l.get("stageHistory") or []:
                if e.get("stage") not in ("CLOSED", "LOST"):
                    continue
                at = e["enteredAt"]
                if neg_at is not None and at >= neg_at:
                    if term_at is None or at < term_at:
                        term, term_at = e["stage"], at
            if term == "CLOSED":
                closed_from_neg += 1
            elif term == "LOST":
                lost_from_neg += 1
            else:
                open_from_neg += 1

        fc = l.get("firstEffectiveContactAt")
        if fc is not None:
            mins = working_duration(l["createdAt"], fc).total_seconds() / 60
            delays.append(mins)
            if first_reply_on_time(l["createdAt"], fc):
                on_time += 1
        fv = l.get("firstVisitAt")
        converted = (l.get("convertedDealId") or "") in closed_ids
        if fv is not None:
            with_visit += 1
            if converted:
                visit_to_deal += 1
            visit_days.append(calendar_days(l["createdAt"], fv))
        if converted:
            with_deal += 1
            deal = next((d for d in closed if str(d["_id"]) == l.get("convertedDealId")), None)
            if deal and deal.get("closedAt"):
                lead_days.append(calendar_days(l["createdAt"], deal["closedAt"]))

    cohort = len(leads)
    sample = len(delays)

    # follow-up on-time
    fu_types = {"CALL", "MEETING", "VISIT", "REMINDER"}
    fu_sample = [a for a in acts if a.get("type") in fu_types]
    fu_on = [a for a in fu_sample if a.get("completedAt") and a.get("scheduledAt") and a["completedAt"] <= a["scheduledAt"]]
    fu_excl = db["activities"].count_documents({
        "status": "COMPLETED",
        "type": {"$in": list(fu_types)},
        "scheduledAt": {"$gte": month_from, "$lte": month_to},
        "$or": [{"completedAt": {"$exists": False}}, {"completedAt": None}],
    })

    deal_days = []
    agree_lag = []
    close_after = []
    for d in closed:
        if d.get("createdAt") and d.get("closedAt"):
            deal_days.append(calendar_days(d["createdAt"], d["closedAt"]))
        if d.get("agreedAt") and d.get("createdAt"):
            agree_lag.append(calendar_days(d["createdAt"], d["agreedAt"]))
        if d.get("agreedAt") and d.get("closedAt"):
            close_after.append(calendar_days(d["agreedAt"], d["closedAt"]))

    def irr(n: float) -> str:
        return f"{n:,.0f} ریال"

    def pct(num: int, den: int) -> str:
        if den <= 0:
            return "—"
        return f"{num}/{den} = {num / den:.1%}"

    def drop(frm: str, to: str) -> str:
        den = entered[frm]
        if den == 0:
            return "—"
        return f"۱ − {entered[to]}/{den} = {1 - entered[to] / den:.1%}"

    names = {uid(strong): strong.get("name"), uid(mid): mid.get("name"), uid(light): light.get("name")}

    print("\n" + "=" * 72)
    print("EXPECTED KPI CHEAT-SHEET  /  برگهٔ تقلب شاخص‌ها")
    print("=" * 72)
    print(f"بازهٔ پیش‌فرض: ماه جاری جلالی {jy}/{jm:02d}  (Asia/Tehran)")
    print(f"امروز جلالی: {jy}/{jm:02d}/{jd:02d}")
    print(f"from={month_from.isoformat()}  to={month_to.isoformat()}")
    print()
    print("ورود:")
    if admin:
        print(f"  SUPER_ADMIN  {uname(admin)}")
        print("               رمز پیش‌فرض دمو: 123456  (اگر حساب بوت‌استرپ است، همان رمز .env)")
    print(f"  مشاور قوی‌تر  {uname(strong)}")
    if uid(mid) != uid(strong):
        print(f"  مشاور دوم     {uname(mid)}")
    if uid(light) not in {uid(strong), uid(mid)}:
        print(f"  مشاور سوم     {uname(light)}")
    print("  رمز مشاوران تازه‌ساخته: Demo1234!")
    print()
    print("صفحات: /reports  (بازه = ماه جاری)  و  /dashboard")
    print("API را فقط اگر خاموش است بالا بیاورید — این اسکریپت به boot وصل نیست.")
    print()
    print("── کارت‌هایی که باید تکان بخورند ──")
    print(f"  فعالیت‌های تکمیل‌شده     {sum(by_type.values())}   {dict(sorted(by_type.items()))}")
    print(f"  فایل ثبت‌شده             {len(props)}   (DRAFT خارج است)")
    print(f"  معاملات بسته (بدون مشارکت) {sale_count}   حجم {irr(sale_vol)}")
    print(f"      SALE                 {by_deal_type['SALE']['count']} × {irr(by_deal_type['SALE']['vol'])}")
    print(f"      RENT                 {by_deal_type['RENT']['count']} × {irr(by_deal_type['RENT']['vol'])}  (= رهن+اجاره×ماه)")
    print(f"      PARTICIPATION جدا    {by_deal_type['PARTICIPATION']['count']} × {irr(by_deal_type['PARTICIPATION']['vol'])}")
    print(f"      معاملهٔ soft-delete  نباید دیده شود ({irr(DELETED_SALE_PRICE)})")
    print()
    print(f"  زمان پاسخ  sample={sample}  excludedWithoutContact={cohort - sample}")
    print(f"      onTimeRate           {pct(on_time, sample)}")
    print(f"      medianMinutes        {median(delays):.1f}")
    print("      به‌موقع: S1 (+۴۰د) ، S2 (ساعت کاری ≈۸۰د) ، S6 ، S7 ، S9")
    print("      دیر: S3 (دوشنبه) ، S4 (چند بی‌پاسخ) ، S10 ، S11 ، S12")
    print("      خارج از میانه: S5 بدون تماس مؤثر")
    print()
    print(f"  تبدیل  cohort={cohort}")
    print(f"      visitRate            {pct(with_visit, cohort)}   (S6,S9,S11,S12 — S8 بدون leadId شمرده نمی‌شود)")
    print(f"      dealRate             {pct(with_deal, cohort)}   (فقط SALE/RENT زنده: S6 و S9)")
    print(f"      visitToDealRate      {pct(visit_to_deal, with_visit)}")
    print()
    print("  قیف / ورود به مرحله (تاریخچهٔ صادقانه، پرش اختراع نشده)")
    for st in ("NEW", "CONTACTED", "INTERESTED", "NEGOTIATION", "CLOSED", "LOST"):
        print(f"      entered.{st:<12} {entered[st]}")
    print(f"      drop NEW→CONTACTED           {drop('NEW', 'CONTACTED')}  (S5 و S7 وارد CONTACTED نشدند)")
    print(f"      drop CONTACTED→INTERESTED    {drop('CONTACTED', 'INTERESTED')}")
    print(f"      drop INTERESTED→NEGOTIATION  {drop('INTERESTED', 'NEGOTIATION')}  (منفی = پرش S7/S10 مستقیم به مذاکره)")
    print(f"      closedFromCohort     {pct(entered['CLOSED'], cohort)}")
    print(f"      lostFromCohort       {pct(entered['LOST'], cohort)}")
    if entered_neg:
        print(f"      closedFromNegotiation {pct(closed_from_neg, entered_neg)}")
        print(f"      lostFromNegotiation   {pct(lost_from_neg, entered_neg)}")
        print(f"      openFromNegotiation   {pct(open_from_neg, entered_neg)}")
    print()
    print("  چرخه (روز تقویمی تهران، میانه)")
    print(f"      leadDaysMedian       {median(lead_days):.1f}   n={len(lead_days)}")
    print(f"      visitLagDaysMedian   {median(visit_days):.1f}   n={len(visit_days)}")
    print(f"      dealDaysMedian       {median(deal_days):.1f}   n={len(deal_days)}")
    print(f"      agreeLagDaysMedian   {median(agree_lag):.1f}   n={len(agree_lag)}")
    print(f"      closeAfterAgree      {median(close_after):.1f}   n={len(close_after)}")
    print()
    print(f"  پیگیری به‌موقع  sample={len(fu_sample)}  onTime={len(fu_on)}  "
          f"rate={pct(len(fu_on), len(fu_sample))}  excludedIncomplete={fu_excl}")
    print("      S15 به‌موقع است؛ دیر: S13 + دو NO_ANSWER سناریو ۴ (completed کمی بعد از scheduled)")
    print()
    print("  رتبه‌بندی مشاور (سازمانی)")
    cons_vol: dict[str, float] = {}
    cons_cnt: dict[str, int] = {}
    cons_prop: dict[str, int] = {}
    cons_act: dict[str, int] = {}
    for (cid, typ), row in by_cons_deal.items():
        if typ == "PARTICIPATION":
            continue
        cons_vol[cid] = cons_vol.get(cid, 0) + row["vol"]
        cons_cnt[cid] = cons_cnt.get(cid, 0) + row["count"]
    for p in props:
        cid = p.get("consultantId") or ""
        cons_prop[cid] = cons_prop.get(cid, 0) + 1
    for a in acts:
        cid = a.get("consultantId") or ""
        cons_act[cid] = cons_act.get(cid, 0) + 1
    for cid in sorted(set(list(cons_vol) + list(cons_prop) + list(cons_act)),
                      key=lambda x: cons_vol.get(x, 0), reverse=True):
        print(f"      {names.get(cid) or cid}")
        print(f"         معاملات فروش/اجاره {cons_cnt.get(cid, 0)}  حجم {irr(cons_vol.get(cid, 0))}  "
              f"فایل {cons_prop.get(cid, 0)}  فعالیت {cons_act.get(cid, 0)}")
    print()
    print("سناریوها:")
    print("  1  S1  شنبه ۱۰:۰۰ → CONNECTED +۴۰د  به‌موقع")
    print("  2  S2  پنجشنبه ۱۷:۵۰ → شنبه ۱۰:۱۰  به‌موقع (ساعت کاری)")
    print("  3  S3  شنبه ۱۰:۰۰ → دوشنبه CONNECTED  دیر")
    print("  4  S4  چند NO_ANSWER سپس CONNECTED  (مؤثر = زمان وصل)")
    print("  5  S5  بدون تماس مؤثر  excludedWithoutContact")
    print("  6  S6  مسیر کامل فروش + agreedPrice")
    print("  7  S7  پرش NEW→NEGOTIATION (بدون CONTACTED/INTERESTED)")
    print("  8  S8  VISIT_DONE بدون leadId  در تبدیل نیست")
    print("  9  S9  رهن‌اجاره  حجم = رهن + اجاره×ماه")
    print(" 10  S10 مشارکت  جدا از حجم فروش")
    print(" 11  S11 معامله CLOSED با deletedAt  در KPI نیست")
    print(" 12  S12 LOST بعد از NEGOTIATION")
    print(" 13  S13 پیگیری completedAt > scheduledAt")
    print(" 14  S14 فایل DRAFT خارج / AVAILABLE داخل")
    print(" 15  S15 CALL به‌موقع completedAt ≤ scheduledAt")
    print("=" * 72)


def main() -> None:
    uri, db_name = load_mongo_config()
    print(f"Mongo URI={uri}  database={db_name}")
    client = ensure_mongo(uri)
    db = client[db_name]

    print("\nKEEP (untouched):")
    for name in KEEP_COLLECTIONS:
        print(f"  {name}: {db[name].count_documents({})}")

    print("\nPURGE CRM operational data:")
    purged = purge(db)

    print("\nConsultants:")
    strong, mid, light = ensure_consultants(db["users"])
    admin = admin_info(db["users"])
    if admin:
        print(f"SUPER_ADMIN kept: {admin.get('name')} <{admin.get('email')}>")
    else:
        print("WARNING: no SUPER_ADMIN found — login may fail until you create one.")

    print("\nSEED [KPI] scenarios:")
    meta = seed(db, strong, mid, light, admin)
    print("Inserted:")
    for name, n in meta["inserted"].items():
        print(f"  {name}: {n}")

    print_cheat_sheet(db, meta)

    print("\nRe-run / purge again:")
    print("  python3 Backend/scripts/seed_kpi_scenarios.py")
    print("  (purges CRM collections listed above, then re-seeds; never wipes users/sessions)")
    print(f"\nPurged this run: {purged}")


if __name__ == "__main__":
    main()
