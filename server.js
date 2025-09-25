// استيراد المكتبات الضرورية
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const cors = require('cors');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const mongoose = require('mongoose');
const os = require('os');
require('dotenv').config();

// استيراد الاتصال بقاعدة البيانات
const connectDB = require('./config/db');

// إنشاء تطبيق Express
const app = express();
const PORT = process.env.PORT || 3000;

// تمكين trust proxy للعمل مع Vercel
if (process.env.TRUST_PROXY) {
    app.set('trust proxy', parseInt(process.env.TRUST_PROXY) || 1);
}

// Middleware لعرض كل طلب وارد
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// الاتصال بقاعدة البيانات
connectDB()
  .then(() => {
    console.log('تم الاتصال بقاعدة البيانات MongoDB بنجاح');
  })
  .catch(err => {
    console.error('فشل الاتصال بقاعدة البيانات:', err);
  });

// تحديد مجلد التخزين المؤقت لرفع الملفات حسب البيئة
const getTempUploadDir = () => {
    return process.env.NODE_ENV === 'production' ? '/tmp' : 'uploads';
};

// إعداد Multer لرفع الملفات مع معالجة آمنة للمجلدات
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        try {
            // استخدام مجلد تحميل مؤقت على Vercel
            const destDir = getTempUploadDir();
            
            // في البيئة المحلية فقط، حاول إنشاء المجلد إذا لم يكن موجودًا
            if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
                if (!fs.existsSync(destDir)) {
                    try {
                        fs.mkdirSync(destDir, { recursive: true });
                        console.log(`تم إنشاء مجلد التحميلات: ${destDir}`);
                    } catch (err) {
                        console.warn(`لم يتمكن من إنشاء مجلد التحميلات: ${err.message}`);
                        // استخدام مسار بديل في حالة الفشل
                        return cb(null, os.tmpdir());
                    }
                }
            }
            
            cb(null, destDir);
        } catch (error) {
            console.warn(`خطأ في تجهيز مجلد التحميلات: ${error.message}`);
            // استخدام مجلد تحميل آمن في حالة حدوث خطأ
            cb(null, '/tmp');
        }
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

// إضافة معالجة آمنة للأخطاء في حالة رفع الملفات
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 ميجابايت كحد أقصى
    },
    fileFilter: (req, file, cb) => {
        // يمكن إضافة تحقق من نوع الملف هنا
        cb(null, true);
    }
}).single('file');

// استبدال وظيفة رفع الملف لتعامل أكثر أمانًا مع الأخطاء
const safeUpload = (req, res, next) => {
    upload(req, res, function(err) {
        if (err instanceof multer.MulterError) {
            // خطأ من Multer
            return res.status(400).json({
                success: false,
                message: `خطأ في رفع الملف: ${err.message}`
            });
        } else if (err) {
            // خطأ غير متوقع
            console.error('خطأ في رفع الملف:', err);
            return res.status(500).json({
                success: false,
                message: 'حدث خطأ غير متوقع أثناء رفع الملف'
            });
        }
        // لا توجد أخطاء، متابعة معالجة الطلب
        next();
    });
};

// إعدادات الأمان
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://cdnjs.cloudflare.com",
                "https://fonts.googleapis.com",
                "https://checkout.kashier.io"
            ],
            scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://cdnjs.cloudflare.com",
                "https://checkout.kashier.io"
            ],
            fontSrc: [
                "'self'",
                "https://cdnjs.cloudflare.com",
                "https://fonts.googleapis.com",
                "https://fonts.gstatic.com"
            ],
            imgSrc: [
                "'self'",
                "data:",
                "https://randomuser.me",
                "https://images.unsplash.com",
                "https://images.pexels.com",
                "https://checkout.kashier.io"
            ],
            connectSrc: [
                "'self'",
                "https://checkout.kashier.io",
                "https://api.kashier.io"
            ],
            frameSrc: [
                "'self'",
                "https://checkout.kashier.io"
            ],
            objectSrc: ["'none'"]
        }
    }
}));

// تكوين CORS محسن للعمل مع Vercel
app.use(cors({
    origin: function (origin, callback) {
        // السماح بالطلبات بدون أصل (تطبيقات المحمول، إلخ)
        if (!origin) return callback(null, true);
        
        // في البيئة المحلية السماح بجميع الأصول
        if (process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }
        
        // في الإنتاج، السماح بدوماين الموقع والدومينات الفرعية
        const allowedOrigins = [
            'https://seif-t-store.vercel.app',
            'https://www.seif-t-store.vercel.app',
            /https:\/\/.*\.vercel\.app$/
        ];
        
        if (allowedOrigins.some(allowedOrigin => {
            if (allowedOrigin instanceof RegExp) {
                return allowedOrigin.test(origin);
            }
            return allowedOrigin === origin;
        })) {
            return callback(null, true);
        }
        
        return callback(null, true); // مؤقتاً للسماح بجميع الأصول حتى يتم حل المشكلة
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma', 'X-Requested-With'],
    credentials: true
}));

// إضافة cookie parser middleware
app.use(cookieParser());

// إضافة Express JSON و URL encoded middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// إضافة رؤوس إضافية لدعم المصادقة والكوكيز
app.use((req, res, next) => {
    // إضافة رؤوس ضرورية للعمل مع Vercel
    res.header('Access-Control-Allow-Credentials', 'true');
    
    // التأكد من السماح بالكوكيز في الاستجابات
    if (req.headers.origin) {
        res.header('Access-Control-Allow-Origin', req.headers.origin);
    }
    
    // معالجة طلبات OPTIONS
    if (req.method === 'OPTIONS') {
        res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept,Accept-Version,Content-Length,Content-MD5,Date,X-Api-Version');
        return res.sendStatus(200);
    }
    
    next();
});

// إضافة middleware خاص لمعالجة الكوكيز في Vercel
app.use((req, res, next) => {
    // تعيين دالة مخصصة لإنشاء الكوكيز مع إعدادات Vercel المناسبة
    const originalCookie = res.cookie;
    res.cookie = function(name, value, options = {}) {
        // إعدادات افتراضية للكوكيز في Vercel
        const defaultOptions = {
            secure: process.env.COOKIE_SECURE === 'true',
            httpOnly: false,
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: parseInt(process.env.SESSION_MAX_AGE) || 7 * 24 * 60 * 60 * 1000,
            domain: process.env.COOKIE_DOMAIN || undefined
        };
        
        // دمج الخيارات مع الإعدادات الافتراضية
        const finalOptions = { ...defaultOptions, ...options };
        
        console.log(`[Cookie] إنشاء كوكي: ${name}, خيارات:`, finalOptions);
        
        return originalCookie.call(this, name, value, finalOptions);
    };
    
    next();
});

// إعدادات الجلسة مع تخزين MongoDB
app.use(session({
    name: 'seef_session',
    secret: process.env.SESSION_SECRET || 'seef_store_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI || 'mongodb+srv://sportsmutch:WRNCjnWUxAmdJmSp@dataaaaa.ntmr85q.mongodb.net/?retryWrites=true&w=majority&appName=dataaaaa',
        collectionName: 'sessions',
        ttl: parseInt(process.env.SESSION_MAX_AGE) / 1000 || 30 * 24 * 60 * 60, // 30 يوم بالثواني
        autoRemove: 'native', // إزالة تلقائية للجلسات المنتهية الصلاحية
        autoRemoveInterval: 10, // فحص كل 10 دقائق
        touchAfter: 24 * 3600 // كسول التحديث: تحديث مرة واحدة كل 24 ساعة
    }),
    cookie: {
        secure: process.env.COOKIE_SECURE === 'true', // استخدام متغير البيئة
        httpOnly: false, // السماح للـ JavaScript بالوصول للكوكيز
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // تغيير sameSite للإنتاج
        maxAge: parseInt(process.env.SESSION_MAX_AGE) || 30 * 24 * 60 * 60 * 1000, // استخدام متغير البيئة
        domain: process.env.COOKIE_DOMAIN || undefined // استخدام متغير البيئة للدومين
    }
}));

// اختبار تحميل الجلسة
app.use((req, res, next) => {
    console.log(`[DEBUG] طلب جديد: ${req.method} ${req.url}`);
    console.log(`[DEBUG] معرف الجلسة: ${req.sessionID}`);
    console.log('[DEBUG] بيانات الجلسة:', req.session);
    console.log('[DEBUG] كوكيز:', req.headers.cookie);
    next();
});

// إضافة بيانات تصحيح الجلسة للتأكد من استلام الكوكيز في البرودكشن
app.use((req, res, next) => {
    // عند استلام أي طلب تسجيل دخول جديد
    if (req.method === 'POST' && req.path === '/api/auth/login') {
        console.log(`[${new Date().toISOString()}] محاولة تسجيل دخول جديدة`);
    }
    
    // تسجيل حالة الجلسة للتصحيح
    if (req.session) {
        console.log(`[${new Date().toISOString()}] حالة الجلسة: ${req.session.userId ? 'متصل' : 'غير متصل'}`);
    }
    
    next();
});

// معالجة البيانات المرسلة بتنسيق JSON أو form-urlencoded
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// إعادة توجيه المسارات المنتهية بـ .html إلى نفس المسار بدون امتداد
app.use((req, res, next) => {
    if (req.path.endsWith('.html')) {
        const newPath = req.path.slice(0, -5); // إزالة .html
        console.log(`[${new Date().toISOString()}] إعادة توجيه من ${req.path} إلى ${newPath}`);
        return res.redirect(301, newPath);
    }
    next();
});

// تحديد المجلدات العامة
app.use(express.static(path.join(__dirname)));

// --------- المسارات والتوجيه (Routing) ---------

// استيراد المسارات
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const paymentsRoutes = require('./routes/payments');
const ordersRoutes = require('./routes/orders');
const ratingsRoutes = require('./routes/ratings');

// استخدام المسارات
app.use('/api/auth', authRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/ratings', ratingsRoutes);

// إضافة test route مباشر للـ callback (قبل app.use)
app.get('/api/payments/payment-callback', (req, res) => {
    console.log('🔥 Direct callback route hit!', req.query);
    res.json({
        success: true,
        message: 'Callback received - Direct Route',
        query: req.query,
        timestamp: new Date().toISOString()
    });
});

// إضافة تسجيل خاص للـ payment callback
app.use('/api/payments/payment-callback', (req, res, next) => {
    console.log(`[${new Date().toISOString()}] تم استلام Payment Callback:`, {
        method: req.method,
        url: req.url,
        query: req.query,
        headers: req.headers
    });
    next();
});

app.use('/api/payments', paymentsRoutes);

// إضافة وسيط للتصحيح لمراقبة طلبات مسارات الرسائل
app.use('/api/messages', (req, res, next) => {
    console.log(`[${new Date().toISOString()}] طلب API للرسائل: ${req.method} ${req.url}`);
    next();
}, messageRoutes);

// الصفحة الرئيسية
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'index.html'));
});

// صفحة المنتجات
app.get('/products', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'products.html'));
});

// صفحة فريق العمل
app.get('/team', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'team.html'));
});

// صفحة الضمان
app.get('/warranty', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'warranty.html'));
});
app.get('/terms', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'terms.html'));
});

// صفحة الرسائل
app.get('/messages', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'messages.html'));
});

// صفحة التحميلات
app.get('/downloads', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'downloads.html'));
});

// صفحة التقييمات
app.get('/rates', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'rates.html'));
});

// صفحة VIP - التطبيقات المدفوعة والمهكرة (محمية - تحتاج صلاحية VIP أو Admin)
app.get('/vip', async (req, res) => {
    try {
        // التحقق من وجود جلسة صالحة
        if (!req.session.userId) {
            return res.redirect('/login?redirect=vip&message=يجب_تسجيل_الدخول_للوصول_للمحتوى_المميز');
        }
        
        // البحث عن المستخدم والتحقق من صلاحياته
        const User = require('./models/User');
        const user = await User.findById(req.session.userId);
        
        if (!user) {
            // إذا لم يتم العثور على المستخدم، مسح الجلسة
            req.session.destroy();
            return res.redirect('/login?message=جلسة_غير_صالحة');
        }
        
        // التحقق من دور المستخدم - VIP أو Admin فقط
        if (user.role !== 'vip' && user.role !== 'admin') {
            return res.status(403).sendFile(path.join(__dirname, 'html', '404.html'));
        }
        
        // إذا كان المستخدم لديه صلاحية، عرض الصفحة
        res.sendFile(path.join(__dirname, 'html', 'vip.html'));
        
    } catch (error) {
        console.error('خطأ في التحقق من صلاحيات VIP:', error);
        res.status(500).sendFile(path.join(__dirname, 'html', '404.html'));
    }
});

// صفحة تسجيل الدخول
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'login.html'));
});

// صفحة التسجيل
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'register.html'));
});


app.get('/payment-review', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'payment-review.html'));
});

app.get('/profile', (req, res) => {

    if (!req.session.userId) {
        return res.redirect('/login');
    }
    res.sendFile(path.join(__dirname, 'html', 'profile.html'));
});

// صفحة إضافة الرصيد (محمية)
app.get('/add-balance', (req, res) => {
    // التحقق من وجود جلسة صالحة
    if (!req.session.userId) {
        return res.redirect('/login?redirect=add-balance.html');
    }
    res.sendFile(path.join(__dirname, 'html', 'add-balance.html'));
});

// صفحة نتيجة الدفع
app.get('/payment-result', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'payment-result.html'));
});

// صفحة الخطأ 404
app.get('/404', (req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'html', '404.html'));
});

// صفحة الخدمة متاحة قريبًا
app.get('/coming-soon', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'coming-soon.html'));
});

// مسار لمعالجة نموذج الاتصال - توجيه إلى المسار الجديد
app.post('/api/contact', (req, res) => {
    res.redirect(307, '/api/messages');
});

// مسار لرفع الملفات (يمكن استخدامه للصور أو الملفات الأخرى) - تحسين معالجة الأخطاء
app.post('/api/upload', safeUpload, (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                message: 'لم يتم اختيار ملف' 
            });
        }
        
        res.status(200).json({
            success: true,
            message: 'تم رفع الملف بنجاح',
            file: {
                name: req.file.originalname,
                path: req.file.path,
                size: req.file.size
            }
        });
    } catch (error) {
        console.error('خطأ في معالجة الملف المرفوع:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء معالجة الملف'
        });
    }
});

// إضافة API للتحقق من حالة السيرفر
app.get('/api/status', (req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'السيرفر يعمل بشكل صحيح',
        time: new Date().toISOString()
    });
});

// مسار للتحقق من إعدادات النطاق والكوكيز
app.get('/api/domain-check', (req, res) => {
    // إضافة رؤوس CORS إضافية هنا
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    // قراءة معلومات الجلسة
    const sessionInfo = {
        id: req.sessionID,
        userId: req.session.userId || null,
        isNew: req.session.isNew || false
    };
    
    // قراءة معلومات الكوكيز
    let cookiesInfo = {};
    if (req.headers.cookie) {
        req.headers.cookie.split(';').forEach(cookie => {
            const parts = cookie.split('=');
            const name = parts[0].trim();
            const value = parts.slice(1).join('=');
            cookiesInfo[name] = value;
        });
    }
    
    res.status(200).json({
        domain: req.headers.host,
        hasSession: !!req.session,
        isAuthenticated: !!req.session.userId,
        sessionInfo: sessionInfo,
        cookies: cookiesInfo,
        headers: {
            origin: req.headers.origin,
            referer: req.headers.referer
        },
        environment: process.env.NODE_ENV || 'development'
    });
});

// إضافة middleware للتحقق من الروابط التي تحتوي على callback
app.use((req, res, next) => {
    // التحقق مما إذا كان المسار يحتوي على كلمة callback
    if (req.path.toLowerCase().includes('callback')) {
        console.log(`[${new Date().toISOString()}] تم استلام طلب دفع:`, {
            path: req.path,
            query: req.query
        });
        // إعادة التوجيه إلى صفحة المراجعة مع نفس المعلمات
        return res.sendFile(path.join(__dirname, 'public/payment-review.html'));
    }
    next();
});

// معالج خطأ 404 في نهاية جميع المسارات المحددة
app.use((req, res, next) => {
    res.status(404).sendFile(path.join(__dirname, 'html', '404.html'));
});

// معالجة الأخطاء
app.use((err, req, res, next) => {
    console.error(err.stack);
    // إظهار تفاصيل الخطأ في وضع التطوير فقط
    if (process.env.NODE_ENV !== 'production') {
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ في الخادم',
            error: err.message,
            stack: err.stack
        });
    }
    res.status(500).json({
        success: false,
        message: 'حدث خطأ في الخادم'
    });
});

// تشغيل السيرفر محليًا فقط
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`تم تشغيل السيرفر على المنفذ ${PORT}`);
        console.log(`يمكنك الوصول للموقع على: http://localhost:${PORT}`);
    });
}

// تصدير التطبيق لاستخدامه مع Vercel
module.exports = app;
