/* ==========================================================================
   إعدادات بوابات تسجيل الدخول الحقيقي (OAuth 2.0 — Google & Facebook & Firebase)
   مكتب أبحاث للخدمات الأكاديمية — https://abhath-office.com
   ========================================================================== */
window.ABHATH_OAUTH_CONFIG = {
  // معرّف عميل Google OAuth 2.0 العام للويب
  googleClientId: "184708156506-ni3aonikhhimh07cgqqo4o8p57d99aja.apps.googleusercontent.com",

  // معرّف تطبيق Meta لتسجيل الدخول (معطّل مؤقتاً لحين رفع تقييد التحقق التجاري في ميتا)
  facebookAppId: "1930547808305404",
  enableFacebookLogin: false,

  // إعدادات Firebase Authentication & Analytics الرسمية (مشروع abhath-office)
  firebaseConfig: {
    apiKey: "AIzaSyB1M3dQVyBURjUr-Y-d_9Ib_lN9q8nZWq4",
    authDomain: "abhath-office.firebaseapp.com",
    projectId: "abhath-office",
    storageBucket: "abhath-office.firebasestorage.app",
    messagingSenderId: "184708156506",
    appId: "1:184708156506:web:7377893a15b3b9a8d19c63",
    measurementId: "G-CVVPW80GKB"
  }
};
