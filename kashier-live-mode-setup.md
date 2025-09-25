# تحديث Kashier إلى Live Mode ✅

## التغييرات المطبقة:

### 1. routes/payments.js
- ✅ تحديث API من Test Mode إلى Live Mode
- ✅ إضافة Live API Key: `8428a302-a801-4c0a-b90d-aa4bead0ca06`
- ✅ إضافة Live Secret Key
- ✅ تغيير `mode=test` إلى `mode=live`
- ✅ تحديث URLs للإنتاج (Vercel)
- ✅ إضافة متغيرات البيئة للأمان

### 2. html/add-balance.html
- ✅ تأكيد `testMode: false`
- ✅ إضافة `mode: "live"`
- ✅ Live API Key محدث بالفعل

### 3. vercel.json
- ✅ إضافة متغيرات البيئة:
  - `KASHIER_MERCHANT_ID`
  - `KASHIER_API_KEY`
  - `KASHIER_SECRET`

### 4. الميزات الجديدة:
- 🔄 **التبديل التلقائي:** يستخدم Live Mode في الإنتاج و Test Mode في التطوير
- 🔒 **الأمان:** البيانات الحساسة في متغيرات البيئة
- 📊 **تسجيل المراقبة:** رسائل console للتأكد من الوضع الصحيح

## الإعدادات الحالية:

### Live Mode Settings:
```javascript
MERCHANT_ID: "MID-32839-729"
API_KEY: "8428a302-a801-4c0a-b90d-aa4bead0ca06"
MODE: "live" (في الإنتاج)
BASE_URL: "https://seif-t-store.vercel.app"
```

### Test Mode Settings (للتطوير المحلي):
```javascript
MODE: "test" (في localhost)
BASE_URL: "http://localhost:3000"
```

## للتأكد من التحديث:

### 1. تحقق من Console Logs:
بعد رفع التحديثات، ستجد في سجلات Vercel:
```
[Kashier] تشغيل في وضع: live
[Kashier] معرف التاجر: MID-32839-729
```

### 2. اختبر الدفع:
- انتقل لصفحة إضافة الرصيد
- جرب عملية دفع صغيرة
- تأكد من أن URL يحتوي على `mode=live`

### 3. تحقق من Network Tab:
- افتح Developer Tools → Network
- راقب طلبات `/api/payments/create-kashier-payment`
- تأكد من أن الـ paymentUrl يحتوي على `mode=live`

## طرق الدفع المتاحة في Live Mode:
- 💳 **Card**: فيزا، ماسترCard
- 📱 **Wallet**: محافظ رقمية
- 🏦 **InstaPay**: فوري
- 💰 **Basata**: باساتا

## نصائح مهمة:
1. **اختبر بمبالغ صغيرة أولاً** قبل التشغيل الكامل
2. **راقب المعاملات** في dashboard Kashier
3. **تأكد من webhooks** تعمل بشكل صحيح
4. **احفظ backup** من الإعدادات القديمة

## في حالة الحاجة للعودة لـ Test Mode:
```javascript
// في routes/payments.js
const KASHIER_MODE = 'test'; // غير هذا السطر

// في vercel.json
"NODE_ENV": "development" // أو احذف هذا المتغير
```

---
**تم ✅ Kashier API أصبح جاهز للـ Live Mode!**
