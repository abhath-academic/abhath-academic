#!/usr/bin/env python3
"""
Cloud Automated Publisher — Official Facebook Page Story (Story Ring ONLY, ZERO Feed Post)
Runs daily at 20:00 Baghdad time (17:00 UTC) via GitHub Actions.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta

PAGE_ID = "109350874102110"
BAGHDAD_TZ = timezone(timedelta(hours=3))
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(REPO_ROOT, "status", "manifest.json")


def main():
    token = (os.environ.get("FB_PAGE_ACCESS_TOKEN") or "").strip()
    if not token:
        print("FB_PAGE_ACCESS_TOKEN secret is not configured yet.")
        sys.exit(1)

    verify_only = (os.environ.get("VERIFY_ONLY") or "").strip().lower() == "true"
    today_str = (os.environ.get("TARGET_DATE") or "").strip()
    if not today_str:
        today_str = datetime.now(BAGHDAD_TZ).strftime("%Y-%m-%d")

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    entry = next((item for item in manifest if item["date"] == today_str), None)
    if not entry:
        # Seamless 30-day rolling cycle after 2027-01-20 so daily stories continue automatically
        idx = datetime.strptime(today_str, "%Y-%m-%d").toordinal() % len(manifest)
        entry = manifest[idx]

    img_url = f"https://abhath-office.com/status/{entry['filename']}"

    if verify_only:
        req_me = urllib.request.Request(
            f"https://graph.facebook.com/v21.0/{PAGE_ID}?fields=id,name",
            headers={"Authorization": f"Bearer {token}"},
        )
        with urllib.request.urlopen(req_me) as r_me:
            page_info = json.loads(r_me.read().decode("utf-8"))
        req_img = urllib.request.Request(img_url, method="HEAD")
        with urllib.request.urlopen(req_img) as r_img:
            img_status = r_img.status
        print(f"[CLOUD VERIFIED] Connected to Page {page_info.get('name')} ({page_info.get('id')}) | Card #{entry['id']} HTTP {img_status}")
        return

    print(f"Publishing Story-ONLY for Baghdad date {today_str}: Card #{entry['id']} ({entry['filename']})")

    # Step 1: Upload photo strictly unpublished (NO scheduled_publish_time -> NEVER creates a Page Feed post)
    b1 = urllib.parse.urlencode({
        "url": img_url,
        "published": "false",
    }).encode("utf-8")
    req1 = urllib.request.Request(
        f"https://graph.facebook.com/v21.0/{PAGE_ID}/photos",
        data=b1,
        method="POST",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req1) as r1:
        photo_id = json.loads(r1.read().decode("utf-8"))["id"]

    # Step 2: Publish unpublished photo EXCLUSIVELY to Facebook Page Story Ring (/photo_stories)
    b2 = urllib.parse.urlencode({
        "photo_id": photo_id,
    }).encode("utf-8")
    req2 = urllib.request.Request(
        f"https://graph.facebook.com/v21.0/{PAGE_ID}/photo_stories",
        data=b2,
        method="POST",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req2) as r2:
        res2 = json.loads(r2.read().decode("utf-8"))

    print("Story published exclusively to Page Story Ring:", json.dumps(res2, ensure_ascii=False))


if __name__ == "__main__":
    main()
