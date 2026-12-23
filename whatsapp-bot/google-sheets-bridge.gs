/**
 * جسر الربط التلقائي المجاني مع جدول Google Sheets الرسمي لمكتب أبحاث
 * Spreadsheet ID: 14QrgsIUSSzckKQ-mIAUMAYbxxamkMWWmnrndivHljhU
 *
 * طريقة التفعيل (دقيقة واحدة فقط من داخل جدول Google Sheets):
 * 1. افتح جدول المتابعة والحجوزات -> من القائمة العلوية اختر: الإضافات (Extensions) -> Apps Script
 * 2. الصق هذا الكود واضغط: نشر (Deploy) -> نشر جديد (New deployment) -> تطبيق ويب (Web app)
 * 3. اجعل "من لديه حق الوصول" = أي شخص (Anyone) ثم انسخ رابط الـ Web App وضعه في متغير SHEETS_WEBHOOK_URL.
 *
 * النتيجة: كل حجز يصدر من بوت واتساب أو من صفحة الحجز في الموقع يُسجَّل تلقائياً في تبويب Bookings
 * ويُضاف تلقائياً إلى تبويب Tracking ليتمكن الباحث من تتبع حالة طلبه فوراً!
 */

const SPREADSHEET_ID = "14QrgsIUSSzckKQ-mIAUMAYbxxamkMWWmnrndivHljhU";

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // 1. تسجيل كامل بيانات الباحث ورقم هاتفه في تبويب الحجوزات الخاص بالإدارة (Bookings)
    let bookingsSheet = ss.getSheetByName("Bookings");
    if (!bookingsSheet) {
      bookingsSheet = ss.insertSheet("Bookings");
    }
    bookingsSheet.appendRow([
      payload.code || "",
      payload.createdAt || new Date().toISOString(),
      payload.name || "",
      payload.phone || "",
      payload.service || "",
      payload.specialty || "",
      payload.notes || "",
      payload.channel || "WhatsApp API",
      payload.stageLabel || "1 - استلام وتقييم أولي"
    ]);

    // 2. إضافة سطر التتبع العام (بدون رقم هاتف الباحث حفاظاً على الخصوصية) في تبويب Tracking
    const trackingSheet = ss.getSheetByName("Tracking");
    if (trackingSheet) {
      trackingSheet.appendRow([
        payload.code || "",
        payload.specialty || payload.name || "باحث أكاديمي",
        payload.service || "استشارة أكاديمية",
        "1 - استلام وتقييم أولي",
        "20%",
        "تم استلام طلبكم عبر نظام الحجز الآلي وسيقوم المستشار المختص بالتواصل معكم قريباً.",
        (payload.createdAt || "").slice(0, 10)
      ]);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true, code: payload.code }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
