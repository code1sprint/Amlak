#!/usr/bin/env python3
"""
Cleanup and normalize preferredAreas in leads (splits compound delimited strings).
Can update JSON files locally or connect to MongoDB directly.

Usage:
  python3 scripts/cleanup_lead_areas.py --json amlak.leads.json
  python3 scripts/cleanup_lead_areas.py --mongo "mongodb://localhost:27017" --db amlak
"""

import sys
import re
import json
import argparse

DELIMITERS = re.compile(r'[/\\,،;\-–—|]+')

def split_and_clean_areas(areas):
    if not areas:
        return []
    out = []
    seen = set()
    for a in areas:
        if not a:
            continue
        parts = DELIMITERS.split(str(a))
        for part in parts:
            clean = part.strip()
            if not clean:
                continue
            key = clean.lower()
            if key not in seen:
                seen.add(key)
                out.append(clean)
    return out

def process_json_file(path):
    print(f"Reading {path}...")
    with open(path, 'r', encoding='utf-8') as f:
        leads = json.load(f)

    updated_count = 0
    for l in leads:
        orig = l.get('preferredAreas', [])
        cleaned = split_and_clean_areas(orig)
        if cleaned != orig:
            updated_count += 1
            l['preferredAreas'] = cleaned

    if updated_count > 0:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(leads, f, ensure_ascii=False, indent=2)
        print(f"Updated {updated_count} leads in {path}")
    else:
        print(f"No changes needed in {path}")

def process_mongo(uri, db_name):
    try:
        from pymongo import MongoClient
    except ImportError:
        print("pymongo is required for MongoDB update. Install with: pip install pymongo")
        sys.exit(1)

    print(f"Connecting to MongoDB at {uri} (database: {db_name})...")
    client = MongoClient(uri)
    db = client[db_name]
    leads_col = db["leads"]

    cursor = leads_col.find({"preferredAreas": {"$exists": True, "$ne": []}})
    updated_count = 0

    for doc in cursor:
        orig = doc.get('preferredAreas', [])
        cleaned = split_and_clean_areas(orig)
        if cleaned != orig:
            leads_col.update_one(
                {"_id": doc["_id"]},
                {"$set": {"preferredAreas": cleaned}}
            )
            updated_count += 1

    print(f"Successfully migrated {updated_count} leads in MongoDB collection 'leads'.")

def main():
    parser = argparse.ArgumentParser(description="Clean up lead preferredAreas")
    parser.add_argument("--json", help="Path to json file to clean")
    parser.add_argument("--mongo", help="MongoDB connection URI")
    parser.add_argument("--db", default="amlak", help="MongoDB database name (default: amlak)")
    args = parser.parse_args()

    if args.json:
        process_json_file(args.json)
    elif args.mongo:
        process_mongo(args.mongo, args.db)
    else:
        # Default: clean local json files if present
        for f in ["amlak.leads.json", "exports/leads.json"]:
            try:
                process_json_file(f)
            except FileNotFoundError:
                pass

if __name__ == "__main__":
    main()
