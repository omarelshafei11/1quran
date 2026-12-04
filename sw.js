// إصدار التخزين المؤقت للتطبيق (يدعم التثبيت المباشر والعمل الكامل بدون إنترنت)
const CACHE_NAME = "omarelshafei-quran-pwa-v3";
const OFFLINE_AUDIO_CACHE = "omarelshafei-quran-offline-audio-v1";

// الملفات الأساسية المطلوبة لتشغيل واجهة التطبيق بدون إنترنت
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./1000529194.jpg"
];

// تثبيت التطبيق وحفظ الملفات الأساسية للعمل بدون إنترنت فور الفتح
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

// تفعيل النسخة الجديدة وحذف أي تخزين مؤقت قديم (مع الإبقاء على التلاوات المحفوظة)
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== OFFLINE_AUDIO_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// استراتيجية ذكية: تشغيل التلاوات المحفوظة بدون نت فوراً، والشبكة أولاً لملفات التطبيق لضمان وصول التحديثات
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // إذا كانت تلاوة صوتية خارجية محفوظة في ذاكرة أوفلاين، شغّلها من الذاكرة مباشرة عند انقطاع النت
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.open(OFFLINE_AUDIO_CACHE).then((cache) =>
        cache.match(req.url).then((cachedAudio) => cachedAudio || fetch(req))
      )
    );
    return;
  }

  // جلب ملفات الموقع من الشبكة أولاً، والرجوع للنسخة المحفوظة تلقائياً عند انقطاع الإنترنت
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});