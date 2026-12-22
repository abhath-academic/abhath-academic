#!/usr/bin/env python3
"""
Automated Daily Academic Telegram Channel Publisher — مكتب أبحاث للخدمات الأكاديمية
Publishes one high-value scholarly tip per day with forward-friendly inline CTA buttons
pointing to https://abhath-office.com/ and WhatsApp Business (+964 771 760 3358).
"""

import datetime
import json
import os
import sys
import urllib.error
import urllib.request


def main() -> int:
    bot_token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    channel_id = os.environ.get("TELEGRAM_CHANNEL_ID", "").strip()

    if not bot_token or not channel_id:
        print(
            "[INFO] TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID is not set yet in GitHub Secrets. "
            "Skipping gracefully until configured."
        )
        return 0

    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    posts_path = os.path.join(repo_root, "data", "telegram_academic_posts.json")
    with open(posts_path, "r", encoding="utf-8") as f:
        posts = json.load(f)

    if not posts:
        print("[ERROR] No posts found in data/telegram_academic_posts.json")
        return 1

    override_idx = os.environ.get("POST_INDEX", "").strip()
    if override_idx.isdigit():
        idx = int(override_idx) % len(posts)
    else:
        baghdad_now = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=3)
        day_of_year = baghdad_now.timetuple().tm_yday
        idx = day_of_year % len(posts)

    post = posts[idx]
    text = (
        f"📌 <b>{post['category']}</b>\n"
        f"<b>{post['title']}</b>\n\n"
        f"{post['body']}\n\n"
        f"━━━━━━━━━━━━━━\n"
        f"🏛 <b>مكتب أبحاث للخدمات الأكاديمية — بغداد</b>\n"
        f"📞 هاتف وواتساب: <code>07717603358</code>\n"
        f"🌐 الموقع الرسمي: https://abhath-office.com"
    )

    payload = {
        "chat_id": channel_id,
        "text": text,
        "parse_mode": "HTML",
        "disable_web_page_preview": False,
        "reply_markup": {
            "inline_keyboard": [
                [{"text": post.get("btn_text", "🌐 فتح البوابة الأكاديمية"), "url": post["link"]}],
                [
                    {"text": "💬 استشارة واتساب", "url": "https://wa.me/9647717603358"},
                    {"text": "🌐 الموقع الرسمي", "url": "https://abhath-office.com/"},
                ],
            ]
        },
    }

    api_url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    req = urllib.request.Request(
        api_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            msg_id = body.get("result", {}).get("message_id")
            print(f"[SUCCESS] Published Telegram Academic Post #{post['id']} (message_id={msg_id})")
            return 0
    except urllib.error.HTTPError as e:
        err_txt = e.read().decode("utf-8", errors="replace")
        print(f"[ERROR] Telegram API HTTP {e.code}: {err_txt}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
