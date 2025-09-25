# إصلاح مشكلة الجلسات والكوكيز في Vercel

## المشكلة الأساسية
عند رفع الموقع على Vercel، الجلسات والكوكيز لا تعمل بشكل صحيح، مما يؤدي إلى عدم قدرة المستخدمين على تسجيل الدخول أو البقاء مسجلين.

## الأسباب الرئيسية
1. **إعدادات الكوكيز غير متوافقة مع Vercel**
2. **عدم وجود Trust Proxy**
3. **إعدادات CORS غير صحيحة**
4. **عدم حفظ الجلسة فورياً**
5. **متغيرات البيئة مفقودة في vercel.json**

## الحلول المطبقة

### 1. تحديث vercel.json
```json
{
  "env": {
    "NODE_ENV": "production",
    "MONGODB_URI": "...",
    "SESSION_SECRET": "seef_store_secret_key_2024",
    "PORT": "80",
    "COOKIE_DOMAIN": "",
    "COOKIE_SECURE": "false",
    "SESSION_MAX_AGE": "604800000",
    "TRUST_PROXY": "1"
  }
}
```

### 2. تحديث إعدادات الجلسة في server.js
```javascript
// إضافة trust proxy
if (process.env.TRUST_PROXY) {
    app.set('trust proxy', parseInt(process.env.TRUST_PROXY) || 1);
}

// تحديث إعدادات الكوكيز
cookie: {
    secure: process.env.COOKIE_SECURE === 'true',
    httpOnly: false,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: parseInt(process.env.SESSION_MAX_AGE) || 30 * 24 * 60 * 60 * 1000,
    domain: process.env.COOKIE_DOMAIN || undefined
}
```

### 3. تحسين CORS
```javascript
app.use(cors({
    origin: function (origin, callback) {
        // منطق معالجة الأصول المسموحة
        return callback(null, true);
    },
    credentials: true
}));
```

### 4. حفظ الجلسة فورياً
```javascript
req.session.save((saveError) => {
    if (saveError) {
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ في حفظ الجلسة'
        });
    }
    // إرسال الرد بعد حفظ الجلسة
    res.json({ success: true });
});
```

### 5. إضافة رؤوس CORS إضافية
```javascript
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Credentials', 'true');
    if (req.headers.origin) {
        res.header('Access-Control-Allow-Origin', req.headers.origin);
    }
    next();
});
```

## اختبار الحل
1. ارفع التحديثات على Vercel
2. اختبر تسجيل الدخول
3. تحقق من حفظ الجلسة في قاعدة البيانات
4. اختبر البقاء مسجل الدخول بعد إعادة تحميل الصفحة

## متابعة المشكلة
إذا استمرت المشكلة، تحقق من:
- سجلات Vercel للأخطاء
- شبكة المطور في المتصفح للكوكيز
- استجابة API للجلسات

## ملاحظات مهمة
- `COOKIE_SECURE` = `false` في Vercel لأن Vercel يتعامل مع HTTPS بطريقة مختلفة
- `sameSite: 'none'` مطلوب في الإنتاج للعمل مع النطاقات المختلفة
- `TRUST_PROXY: 1` ضروري لقراءة عناوين IP الصحيحة من Vercel
