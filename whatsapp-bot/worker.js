/**
 * مكتب أبحاث للخدمات الأكاديمية والاستشارات البحثية — بغداد
 * Official Meta WhatsApp Cloud API (v21.0) 24/7 Booking & Auto-Reply Webhook Server
 * Hosted 100% Free Forever on Cloudflare Workers (Zero Credit Card Required)
 *
 * Environment Variables to configure in Cloudflare Worker Settings -> Variables:
 *   - WHATSAPP_TOKEN          : Permanent System User / Meta App WhatsApp Access Token
 *   - WHATSAPP_PHONE_ID       : Meta WhatsApp Phone Number ID (for the secondary bot SIM)
 *   - WEBHOOK_VERIFY_TOKEN    : Custom verification secret (default: "abhath_verify_2027")
 *   - OFFICE_ALERT_PHONE      : Primary office phone to notify (default: "9647717603358")
 *   - SHEETS_WEBHOOK_URL      : (Optional) Google Apps Script Web App URL to log directly into Google Sheets
 *   - ADMIN_PIN               : PIN to view /admin bookings JSON/UI (default: "2011")
 *
 * Optional KV Namespace Binding:
 *   - ABHATH_KV               : Stores multi-turn user booking sessions & booking records permanently
 */

const GRAPH_VERSION = "v21.0";
const SITE_URL = "https://abhath-office.com";
const PROMOTIONS_PDF_URL = `${SITE_URL}/guides/iraqi-scientific-promotions-2025-abhath.pdf`;
const PROMOTIONS_PDF_FILENAME = "دليل_تعليمات_الترقيات_العلمية_رقم_10_لسنة_2025_مكتب_أبحاث.pdf";
const ORDERS_JSON_URL = `${SITE_URL}/track/orders.json`;
const TRACKING_SHEET_CSV =
  "https://docs.google.com/spreadsheets/d/14QrgsIUSSzckKQ-mIAUMAYbxxamkMWWmnrndivHljhU/gviz/tq?tqx=out:csv&sheet=Tracking";

// Fallback in-memory session/booking store when KV binding isn't attached yet
const MEM_SESSIONS = new Map();
const MEM_BOOKINGS = new Map();
const PROCESSED_MSG_IDS = new Set();

const SERVICES_CATALOG = {
  srv_scopus: {
    title: "استشارات النشر الدولي (Scopus & Clarivate)",
    short: "نشر سكوبس وكلاريفيت",
    intro:
      "🔬 *استشارات النشر الدولي في مستوعبات Scopus و Clarivate (WoS)*\nنعاونك في اختيار مجلات رصينة ومفهرسة فعلياً (Q1–Q4) بعيداً عن المجلات المختطفة والمفترسة، وتنسيق البحث علمياً ومتابعة التحكيم حتى القبول.",
  },
  srv_stats: {
    title: "التحليل الإحصائي المتقدم (SPSS / SmartPLS)",
    short: "التحليل الإحصائي المتقدم",
    intro:
      "📊 *التحليل الإحصائي المتقدم وبناء النماذج القياسية*\nتنفيذ التحليلات الإحصائية الدقيقة عبر (SPSS, SmartPLS 4, AMOS, R, EViews) مع صياغة الجداول والتفسيرات العلمية وفق معايير المجلات العالمية.",
  },
  srv_plag: {
    title: "فحص الاستلال والأصالة والتدقيق الأكاديمي",
    short: "فحص الاستلال والتدقيق",
    intro:
      "🛡️ *فحص الاستلال والأصالة والتدقيق اللغوي والأكاديمي*\nمراجعة علمية ولغوية باللغتين العربية والإنجليزية لضمان التزام البحث بسقف الاقتباس الوزاري (أقل من 20% كلياً و5% للمصدر الواحد).",
  },
  srv_isbn: {
    title: "إصدار ونشر الكتب العلمية المنهجية (ISBN)",
    short: "نشر كتاب علمي بـ ISBN",
    intro:
      "📚 *تحويل الرسائل والأطاريح ونشر الكتب العلمية بـ (ISBN)*\nإخراج ونشر المؤلفات والأطاريح ككتب أكاديمية معتمدة تحمل رقماً معيارياً دولياً (ISBN) ورقم إيداع رسمي لاستثمارها في الترقية العلمية.",
  },
  srv_promo: {
    title: "استشارات ملف الترقية العلمية (تعليمات 2025)",
    short: "استشارات الترقية العلمية",
    intro:
      "⚖️ *استشارات تدقيق وتجهيز ملف الترقية العلمية (رقم 10 لسنة 2025)*\nمراجعة نقاط الجدولين (1 و 2)، فحص رصانة المجلات ومطابقة التخصص الدقيق، وتقدير احتياجك الفعلي من البحوث قبل التقديم.",
  },
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function baghdadNowStr() {
  try {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Baghdad",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
}

function generateBookingCode() {
  const num = Math.floor(2000 + Math.random() * 7999);
  return `ABH-${num}`;
}

async function getSession(env, phone) {
  if (env.ABHATH_KV) {
    const raw = await env.ABHATH_KV.get(`sess:${phone}`);
    return raw ? JSON.parse(raw) : null;
  }
  return MEM_SESSIONS.get(phone) || null;
}

async function setSession(env, phone, data) {
  if (env.ABHATH_KV) {
    if (!data) {
      await env.ABHATH_KV.delete(`sess:${phone}`);
    } else {
      await env.ABHATH_KV.put(`sess:${phone}`, JSON.stringify(data), { expirationTtl: 86400 });
    }
    return;
  }
  if (!data) MEM_SESSIONS.delete(phone);
  else MEM_SESSIONS.set(phone, data);
}

async function saveBooking(env, record) {
  MEM_BOOKINGS.set(record.code, record);
  if (env.ABHATH_KV) {
    await env.ABHATH_KV.put(`book:${record.code}`, JSON.stringify(record));
    const idxRaw = await env.ABHATH_KV.get("bookings_index");
    const idx = idxRaw ? JSON.parse(idxRaw) : [];
    idx.unshift(record);
    await env.ABHATH_KV.put("bookings_index", JSON.stringify(idx.slice(0, 500)));
  }

  // Forward booking to Google Sheets Apps Script bridge if configured
  if (env.SHEETS_WEBHOOK_URL) {
    try {
      await fetch(env.SHEETS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch (_) {}
  }
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

async function lookupOrderStatus(env, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return null;

  // 1. Check KV / recent bookings
  if (env.ABHATH_KV) {
    const kvRaw = await env.ABHATH_KV.get(`book:${code}`);
    if (kvRaw) {
      const b = JSON.parse(kvRaw);
      return {
        code: b.code,
        role: `${b.name} — ${b.specialty}`,
        service: b.service,
        stageLabel: b.stageLabel || "1 - استلام وتقييم أولي",
        progress: b.progress || "20%",
        note:
          b.consultantNote ||
          "تم استلام طلبكم بنجاح في نظام الحجوزات الآلي، وسيقوم المستشار المختص في مكتب أبحاث بالتواصل معكم.",
        updatedAt: b.createdAt,
      };
    }
  }
  if (MEM_BOOKINGS.has(code)) {
    const b = MEM_BOOKINGS.get(code);
    return {
      code: b.code,
      role: `${b.name} — ${b.specialty}`,
      service: b.service,
      stageLabel: b.stageLabel || "1 - استلام وتقييم أولي",
      progress: b.progress || "20%",
      note:
        b.consultantNote ||
        "تم استلام طلبكم بنجاح في نظام الحجوزات الآلي، وسيقوم المستشار المختص في مكتب أبحاث بالتواصل معكم.",
      updatedAt: b.createdAt,
    };
  }

  // 2. Check live Google Sheet Tracking CSV
  try {
    const csvRes = await fetch(`${TRACKING_SHEET_CSV}&cb=${Date.now()}`);
    if (csvRes.ok) {
      const txt = await csvRes.text();
      if (txt && !txt.trim().startsWith("<!DOCTYPE")) {
        const lines = txt.split(/\r?\n/).filter((l) => l.trim().length > 0);
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if ((cols[0] || "").trim().toUpperCase() === code) {
            return {
              code,
              role: cols[1] || "باحث أكاديمي",
              service: cols[2] || "خدمة استشارية",
              stageLabel: cols[3] || "1 - استلام وتقييم أولي",
              progress: cols[4] || "25%",
              note: cols[5] || "طلبكم قيد المتابعة لدى الفريق الاستشاري المختص.",
              updatedAt: cols[6] || "اليوم",
            };
          }
        }
      }
    }
  } catch (_) {}

  // 3. Fallback to orders.json on abhath-office.com
  try {
    const res = await fetch(`${ORDERS_JSON_URL}?cb=${Date.now()}`);
    if (res.ok) {
      const arr = await res.json();
      const hit = (arr || []).find((x) => String(x.code || "").toUpperCase() === code);
      if (hit) {
        return {
          code: hit.code,
          role: hit.role,
          service: hit.service,
          stageLabel: hit.stageLabel,
          progress: `${hit.progress}%`,
          note: hit.note,
          updatedAt: hit.updatedAt,
        };
      }
    }
  } catch (_) {}

  return null;
}

async function sendWhatsAppPayload(env, payload, dryRunOut = null) {
  if (dryRunOut) {
    dryRunOut.push(payload);
    return { simulated: true };
  }
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) {
    return { skipped: "Missing WHATSAPP_TOKEN or WHATSAPP_PHONE_ID" };
  }
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${env.WHATSAPP_PHONE_ID}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      ...payload,
    }),
  });
  return await res.json();
}

async function sendMainMenu(env, to, dryRunOut = null) {
  return sendWhatsAppPayload(
    env,
    {
      to,
      type: "interactive",
      interactive: {
        type: "list",
        header: {
          type: "text",
          text: "مكتب أبحاث للخدمات الأكاديمية",
        },
        body: {
          text:
            "أهلاً بك في نظام الاستقبال والحجوزات الآلي (24 ساعة) لمكتب أبحاث للخدمات الأكاديمية والاستشارات البحثية (+15 عاماً في خدمة الباحثين).\n\n" +
            "• اختر الخدمة المطلوبة من القائمة أدناه لتسجيل طلبك فوراً.\n" +
            "• أو أرسل عبارة (دليل الترقيات) لاستلام نسخة PDF الكاملة مجاناً.\n" +
            "• أو أرسل كود طلبك (مثل ABH-1001) لمعرفة حالة إنجازه:",
        },
        footer: {
          text: "abhath-office.com | الاستشارات المباشرة: 07717603358",
        },
        action: {
          button: "اختر الخدمة أو الطلب",
          sections: [
            {
              title: "حجز الخدمات الأكاديمية",
              rows: [
                {
                  id: "srv_scopus",
                  title: "النشر في سكوبس وكلاريفيت",
                  description: "اختيار مجلات رصينة Q1–Q4 وتنسيق ومتابعة النشر",
                },
                {
                  id: "srv_stats",
                  title: "التحليل الإحصائي المتقدم",
                  description: "تحليل SPSS و SmartPLS 4 وتفسير الجداول والنتائج",
                },
                {
                  id: "srv_plag",
                  title: "فحص الاستلال والتدقيق",
                  description: "معالجة الاقتباس دون 20%/5% والتدقيق اللغوي",
                },
                {
                  id: "srv_isbn",
                  title: "نشر كتاب علمي بـ ISBN",
                  description: "إصدار الكتب والأطاريح برقم إيداع و ISBN دولي",
                },
                {
                  id: "srv_promo",
                  title: "استشارات الترقية العلمية",
                  description: "تدقيق نقاط الجدولين 1 و2 وفق تعليمات 2025",
                },
              ],
            },
            {
              title: "الأدلة ومتابعة الطلبات",
              rows: [
                {
                  id: "srv_guide_pdf",
                  title: "دليل الترقيات 2025 (PDF)",
                  description: "استلام ملف دليل تعليمات الترقيات رقم 10 فوراً",
                },
                {
                  id: "srv_track",
                  title: "متابعة حالة طلب سابق",
                  description: "الاستعلام الفوري عن معاملتك عبر الكود ABH-...",
                },
              ],
            },
          ],
        },
      },
    },
    dryRunOut
  );
}

async function sendPromotionsGuidePdf(env, to, dryRunOut = null) {
  await sendWhatsAppPayload(
    env,
    {
      to,
      type: "document",
      document: {
        link: PROMOTIONS_PDF_URL,
        filename: PROMOTIONS_PDF_FILENAME,
        caption:
          "📘 *دليل تعليمات الترقيات العلمية رقم (10) لسنة 2025*\nمقدّم من مكتب أبحاث للخدمات الأكاديمية والاستشارات البحثية — بغداد.\n\nيتضمن مسار ترويج المعاملة، شرح المواد (1–36)، ومصفوفات وجداول النقاط المعتمدة.",
      },
    },
    dryRunOut
  );

  return sendWhatsAppPayload(
    env,
    {
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: {
          text: "هل ترغب بحجز استشارة علمية لتدقيق ملف ترقيتك أو نشر بحوثك في مستوعبات Scopus و Clarivate الرصينة؟",
        },
        action: {
          buttons: [
            { type: "reply", reply: { id: "srv_promo", title: "حجز استشارة ترقية" } },
            { type: "reply", reply: { id: "srv_scopus", title: "نشر بحث سكوبس" } },
            { type: "reply", reply: { id: "btn_menu", title: "قائمة كل الخدمات" } },
          ],
        },
      },
    },
    dryRunOut
  );
}

async function processIncomingTurn(env, fromPhone, profileName, incomingText, interactiveId, dryRunOut = null) {
  const text = String(incomingText || "").trim();
  const norm = text.replace(/[أإآ]/g, "ا").toLowerCase();
  const actionId = interactiveId || "";

  // Global reset / menu triggers
  if (
    actionId === "btn_menu" ||
    actionId === "btn_cancel" ||
    /^(0|قائمه|قائمة|الخدمات|خدمات|رجوع|الغاء|إلغاء|menu|start)$/i.test(norm)
  ) {
    await setSession(env, fromPhone, null);
    await sendMainMenu(env, fromPhone, dryRunOut);
    return;
  }

  // 1. Direct PDF Lead-Magnet Trigger ("دليل الترقيات")
  if (
    actionId === "srv_guide_pdf" ||
    norm.includes("دليل الترقيات") ||
    norm.includes("تعليمات الترقيات") ||
    norm.includes("دليل الترقيه") ||
    norm === "الدليل"
  ) {
    await setSession(env, fromPhone, null);
    await sendPromotionsGuidePdf(env, fromPhone, dryRunOut);
    return;
  }

  // 2. Direct Order Tracking Lookup ("ABH-XXXX")
  if (actionId === "srv_track") {
    await setSession(env, fromPhone, { step: "AWAIT_TRACK_CODE" });
    await sendWhatsAppPayload(
      env,
      {
        to: fromPhone,
        type: "text",
        text: "🔎 *متابعة حالة طلبك الأكاديمي*\nيرجى إرسال كود الطلب الخاص بك الآن (مثال: *ABH-1001*):",
      },
      dryRunOut
    );
    return;
  }

  const codeMatch = text.match(/ABH-\d{3,6}/i);
  const currentSess = await getSession(env, fromPhone);
  if (codeMatch || (currentSess && currentSess.step === "AWAIT_TRACK_CODE")) {
    const queryCode = codeMatch ? codeMatch[0].toUpperCase() : text.toUpperCase();
    await setSession(env, fromPhone, null);
    const found = await lookupOrderStatus(env, queryCode);
    if (found) {
      await sendWhatsAppPayload(
        env,
        {
          to: fromPhone,
          type: "interactive",
          interactive: {
            type: "button",
            body: {
              text:
                `✅ *تفاصيل حالة الطلب (${found.code})*\n\n` +
                `• *الخدمة:* ${found.service}\n` +
                `• *الباحث:* ${found.role}\n` +
                `• *المرحلة الحالية:* ${found.stageLabel}\n` +
                `• *نسبة الإنجاز:* ${found.progress}\n` +
                `• *ملاحظة الفريق الاستشاري:* ${found.note}\n` +
                `• *آخر تحديث:* ${found.updatedAt}\n\n` +
                `🌐 رابط التتبع المباشر:\n${SITE_URL}/track/?code=${found.code}`,
            },
            action: {
              buttons: [
                { type: "reply", reply: { id: "btn_menu", title: "القائمة الرئيسية" } },
                { type: "reply", reply: { id: "btn_human", title: "تواصل مع المستشار" } },
              ],
            },
          },
        },
        dryRunOut
      );
    } else {
      await sendWhatsAppPayload(
        env,
        {
          to: fromPhone,
          type: "interactive",
          interactive: {
            type: "button",
            body: {
              text:
                `لم نجد طلباً مسجلاً بالكود (*${queryCode}*).\n` +
                `يرجى التأكد من كتابة الكود بالصيغة الصحيحة (مثل ABH-1001)، أو التواصل مع رقم المتابعة المباشر للمكتب: 07717603358`,
            },
            action: {
              buttons: [
                { type: "reply", reply: { id: "srv_track", title: "إعادة إدخال الكود" } },
                { type: "reply", reply: { id: "btn_menu", title: "حجز طلب جديد" } },
              ],
            },
          },
        },
        dryRunOut
      );
    }
    return;
  }

  // 3. Direct Consultant Contact Card
  if (actionId === "btn_human") {
    await sendWhatsAppPayload(
      env,
      {
        to: fromPhone,
        type: "text",
        text:
          "👨‍🏫 *التواصل المباشر مع مستشار مكتب أبحاث*\n\n" +
          "للمكالمات المباشرة أو محادثة واتساب الإدارة الرئيسية للمكتب:\n" +
          "📞 الهاتف المباشر: +964 771 760 3358\n" +
          "💬 رابط واتساب الإدارة: https://wa.me/9647717603358\n" +
          "✉️ البريد المؤسسي: info@abhath-office.com\n" +
          `🌐 البوابة الرسمية: ${SITE_URL}`,
      },
      dryRunOut
    );
    return;
  }

  // 4. Service Selection -> Start 24/7 Booking Flow
  if (SERVICES_CATALOG[actionId]) {
    const srv = SERVICES_CATALOG[actionId];
    await setSession(env, fromPhone, {
      step: "AWAIT_NAME_SPECIALTY",
      serviceId: actionId,
      serviceTitle: srv.title,
    });
    await sendWhatsAppPayload(
      env,
      {
        to: fromPhone,
        type: "interactive",
        interactive: {
          type: "button",
          body: {
            text:
              `${srv.intro}\n\n` +
              `📝 *خطوة الحجز (1 من 2):*\n` +
              `يرجى كتابة *الاسم الكريم مع اللقب العلمي والتخصص أو الجامعة* في رسالة واحدة:\n` +
              `(مثال: أ.م.د أحمد علي — الهندسة المدنية / جامعة بغداد)`,
          },
          action: {
            buttons: [{ type: "reply", reply: { id: "btn_cancel", title: "رجوع للقائمة" } }],
          },
        },
      },
      dryRunOut
    );
    return;
  }

  // 5. Multi-turn Booking State Machine
  if (currentSess && currentSess.step === "AWAIT_NAME_SPECIALTY") {
    const nextSess = {
      ...currentSess,
      step: "AWAIT_NOTES",
      researcherInfo: text || profileName || "باحث أكاديمي",
    };
    await setSession(env, fromPhone, nextSess);
    await sendWhatsAppPayload(
      env,
      {
        to: fromPhone,
        type: "interactive",
        interactive: {
          type: "button",
          body: {
            text:
              `تشرفنا بك (*${nextSess.researcherInfo}*).\n\n` +
              `📝 *خطوة الحجز (2 من 2):*\n` +
              `اكتب باختصار *تفاصيل المطلوب أو ملاحظاتك حول البحث*، أو اضغط زر (*إتمام الحجز الآن*) لإصدار رقم الطلب فوراً:`,
          },
          action: {
            buttons: [
              { type: "reply", reply: { id: "btn_finish_now", title: "✅ إتمام الحجز الآن" } },
              { type: "reply", reply: { id: "btn_cancel", title: "إلغاء" } },
            ],
          },
        },
      },
      dryRunOut
    );
    return;
  }

  if (currentSess && currentSess.step === "AWAIT_NOTES") {
    const notes = actionId === "btn_finish_now" ? "طلب تواصل مباشر مع المستشار المختص" : text;
    const code = generateBookingCode();
    const nowStr = baghdadNowStr();

    const bookingRecord = {
      code,
      createdAt: nowStr,
      name: currentSess.researcherInfo,
      phone: fromPhone,
      service: currentSess.serviceTitle,
      specialty: currentSess.researcherInfo,
      notes,
      channel: "بوت واتساب الرسمي (24/7)",
      stageLabel: "1 - استلام وتقييم أولي",
      progress: "20%",
    };

    await saveBooking(env, bookingRecord);
    await setSession(env, fromPhone, null);

    // Send official Booking Receipt to the Researcher
    await sendWhatsAppPayload(
      env,
      {
        to: fromPhone,
        type: "interactive",
        interactive: {
          type: "button",
          body: {
            text:
              `🎉 *تم تأكيد استلام وحجز طلبكم بنجاح!*\n\n` +
              `🔖 *رقم الحجز والمتابعة:* *${code}*\n` +
              `📌 *الخدمة:* ${bookingRecord.service}\n` +
              `👤 *الباحث والتخصص:* ${bookingRecord.name}\n` +
              `🗒️ *التفاصيل:* ${bookingRecord.notes}\n` +
              `🕒 *وقت التسجيل:* ${nowStr} (توقيت بغداد)\n\n` +
              `سيقوم المستشار المختص في *مكتب أبحاث* بمراجعة طلبكم والتواصل معكم على رقمكم هذا في أقرب وقت.\n\n` +
              `🔎 يمكنك متابعة حالة الطلب في أي وقت بإرسال الكود (*${code}*) هنا أو عبر البوابة:\n` +
              `${SITE_URL}/track/?code=${code}`,
          },
          action: {
            buttons: [
              { type: "reply", reply: { id: "srv_guide_pdf", title: "📘 دليل الترقيات PDF" } },
              { type: "reply", reply: { id: "btn_human", title: "📞 رقم الإدارة المباشر" } },
            ],
          },
        },
      },
      dryRunOut
    );

    // Optional instant notification to the primary office WhatsApp phone (07717603358)
    const officePhone = env.OFFICE_ALERT_PHONE || "9647717603358";
    if (officePhone && officePhone !== fromPhone && !dryRunOut) {
      try {
        await sendWhatsAppPayload(env, {
          to: officePhone,
          type: "text",
          text:
            `🔔 *حجز أكاديمي جديد عبر بوت واتساب (${code})*\n` +
            `• الباحث: ${bookingRecord.name}\n` +
            `• الخدمة: ${bookingRecord.service}\n` +
            `• واتساب الباحث: https://wa.me/${fromPhone}\n` +
            `• الملاحظات: ${bookingRecord.notes}\n` +
            `• التوقيت: ${nowStr}`,
        });
      } catch (_) {}
    }
    return;
  }

  // Default fallback: show interactive Main Menu
  await sendMainMenu(env, fromPhone, dryRunOut);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // 1. Meta WhatsApp Webhook Verification (GET /webhook)
    if (request.method === "GET" && (url.pathname === "/webhook" || url.pathname === "/")) {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");
      const expected = env.WEBHOOK_VERIFY_TOKEN || "abhath_verify_2027";

      if (mode === "subscribe" && token === expected) {
        return new Response(challenge, { status: 200 });
      }
      if (url.pathname === "/") {
        return new Response(
          JSON.stringify({
            service: "Abhath Office WhatsApp Cloud API Booking & Auto-Reply Engine",
            status: "online",
            version: "2027.1",
            website: SITE_URL,
          }),
          { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() } }
        );
      }
      return new Response("Forbidden: Verify token mismatch", { status: 403 });
    }

    // 2. Meta WhatsApp Incoming Webhook Events (POST /webhook)
    if (request.method === "POST" && (url.pathname === "/webhook" || url.pathname === "/")) {
      let body;
      try {
        body = await request.json();
      } catch (_) {
        return new Response("Bad JSON", { status: 400 });
      }

      const entries = body?.entry || [];
      for (const entry of entries) {
        for (const change of entry?.changes || []) {
          const val = change?.value || {};
          const messages = val?.messages || [];
          const contacts = val?.contacts || [];
          const profileName = contacts[0]?.profile?.name || "";

          for (const msg of messages) {
            if (!msg || !msg.from || !msg.id) continue;
            if (PROCESSED_MSG_IDS.has(msg.id)) continue;
            PROCESSED_MSG_IDS.add(msg.id);
            if (PROCESSED_MSG_IDS.size > 1000) {
              const first = PROCESSED_MSG_IDS.values().next().value;
              PROCESSED_MSG_IDS.delete(first);
            }

            const fromPhone = msg.from;
            let text = "";
            let interactiveId = "";

            if (msg.type === "text") {
              text = msg.text?.body || "";
            } else if (msg.type === "interactive") {
              if (msg.interactive?.type === "list_reply") {
                interactiveId = msg.interactive.list_reply.id;
                text = msg.interactive.list_reply.title || "";
              } else if (msg.interactive?.type === "button_reply") {
                interactiveId = msg.interactive.button_reply.id;
                text = msg.interactive.button_reply.title || "";
              }
            } else if (msg.type === "button") {
              interactiveId = msg.button?.payload || "";
              text = msg.button?.text || "";
            } else {
              // Document/image/audio sent by researcher during notes step
              text = "[مرفق ملف أو وسائط من الباحث]";
            }

            await processIncomingTurn(env, fromPhone, profileName, text, interactiveId);
          }
        }
      }

      return new Response("EVENT_RECEIVED", { status: 200 });
    }

    // 3. Website Direct 24/7 Booking Submission Endpoint (POST /api/web-booking)
    if (request.method === "POST" && url.pathname === "/api/web-booking") {
      try {
        const data = await request.json();
        const code = generateBookingCode();
        const nowStr = baghdadNowStr();
        const record = {
          code,
          createdAt: nowStr,
          name: String(data.name || "باحث أكاديمي").trim(),
          phone: String(data.phone || "").trim(),
          service: String(data.service || "استشارة أكاديمية").trim(),
          specialty: String(data.specialty || "").trim(),
          notes: String(data.notes || "").trim(),
          channel: "بوابة الحجز بالموقع (abhath-office.com/book)",
          stageLabel: "1 - استلام وتقييم أولي",
          progress: "20%",
        };
        await saveBooking(env, record);
        return new Response(JSON.stringify({ ok: true, booking: record }), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err) }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
        });
      }
    }

    // 4. Interactive Dry-Run Simulator Endpoint (POST /api/simulate) for testing without Meta credentials
    if (request.method === "POST" && url.pathname === "/api/simulate") {
      const sim = await request.json();
      const out = [];
      await processIncomingTurn(
        env,
        sim.phone || "9647701234567",
        sim.name || "أ.م.د باحث تجريبي",
        sim.text || "",
        sim.interactiveId || "",
        out
      );
      return new Response(JSON.stringify({ ok: true, replies: out }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
      });
    }

    // 5. Office Bookings Admin Feed (GET /api/bookings?pin=...)
    if (request.method === "GET" && url.pathname === "/api/bookings") {
      const pin = url.searchParams.get("pin") || "";
      const expectedPin = env.ADMIN_PIN || "2011";
      if (pin !== expectedPin) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid PIN" }), {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
        });
      }
      let list = Array.from(MEM_BOOKINGS.values());
      if (env.ABHATH_KV) {
        const idxRaw = await env.ABHATH_KV.get("bookings_index");
        if (idxRaw) list = JSON.parse(idxRaw);
      }
      return new Response(JSON.stringify({ ok: true, bookings: list }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
      });
    }

    return new Response("Not Found", { status: 404, headers: corsHeaders() });
  },
};
