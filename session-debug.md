# دليل تشخيص مشاكل الجلسات في Vercel

## التحديثات المطبقة في هذا الإصلاح:

### 1. تحديث إعدادات الكوكيز في JavaScript (js/auth.js)
```javascript
// تحديث SameSite ليكون 'None' في الإنتاج
// إضافة Secure=true مع SameSite=None
// إضافة تسجيل مفصل للتشخيص
```

### 2. تحديث vercel.json
```json
{
  "COOKIE_SECURE": "true",  // ← تغيير من false إلى true
  "TRUST_PROXY": "1",
  "SESSION_MAX_AGE": "604800000"
}
```

### 3. تحديث server.js
```javascript
// إضافة middleware خاص للكوكيز
// تحسين Trust Proxy
// إضافة رؤوس CORS محسنة
```

### 4. تحديث routes/auth.js
```javascript
// إضافة req.session.save() للحفظ الفوري
// إضافة تسجيل مفصل
```

## خطوات التشخيص:

### 1. بعد رفع التحديثات على Vercel:
1. افتح وحدة التحكم في المتصفح (F12)
2. انتقل لصفحة تسجيل الدخول
3. سجل دخولك
4. راقب الرسائل في وحدة التحكم

### 2. استخدم دالة الاختبار:
```javascript
// في وحدة التحكم، اكتب:
testSessionAndCookies()
```

### 3. تحقق من الشبكة:
- انتقل لتبويب Network
- ابحث عن طلبات `/api/auth/login`
- تحقق من الرؤوس (Headers)
- ابحث عن `Set-Cookie` في Response Headers

### 4. تحقق من الكوكيز:
- انتقل لتبويب Application
- اختر Cookies من الجانب الأيسر
- تحقق من وجود `seef_session`

## المشاكل المحتملة وحلولها:

### المشكلة: الكوكيز لا تُحفظ
**الحل:** تأكد من أن SameSite=None مع Secure=true

### المشكلة: الجلسة تنتهي فوراً
**الحل:** تحقق من أن req.session.save() يعمل بشكل صحيح

### المشكلة: CORS errors
**الحل:** تأكد من أن origin مسموح في CORS

### المشكلة: Trust Proxy
**الحل:** تأكد من أن TRUST_PROXY=1 في متغيرات البيئة

## رسائل التشخيص المتوقعة:

✅ **نجح تسجيل الدخول:**
```
[تسجيل الدخول] نجح تسجيل الدخول
[setCookie] اسم: userId, SameSite: None
[Cookie] إنشاء كوكي: seef_session
```

❌ **فشل تسجيل الدخول:**
```
[تسجيل الدخول] استجابة الخادم: 401
CORS error
Cookie not set
```

## إذا استمرت المشكلة:

1. **تحقق من سجلات Vercel:**
   - انتقل لـ Vercel Dashboard
   - اختر المشروع
   - انتقل لتبويب Functions
   - تحقق من الأخطاء

2. **اختبر API مباشرة:**
   ```bash
   curl -X POST https://your-app.vercel.app/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@test.com","password":"password"}' \
     -c cookies.txt -v
   ```

3. **تحقق من MongoDB:**
   - تأكد من أن قاعدة البيانات متاحة
   - تحقق من collection "sessions"

## الحل النهائي المحتمل:

إذا لم تنجح كل الحلول السابقة، المشكلة قد تكون في:
- إعدادات Vercel الداخلية
- قيود أمنية في المتصفح
- مشاكل في MongoDB Atlas

في هذه الحالة، جرب:
1. استخدام JWT tokens بدلاً من sessions
2. استخدام خدمة كوكيز خارجية
3. التبديل لاستضافة أخرى مؤقتاً للاختبار
