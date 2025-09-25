/**
 * سكريبت نشر إصلاح مشكلة تسجيل الدخول
 * يتم تشغيل هذا السكريبت مرة واحدة بعد نشر التحديثات للتأكد من إعداد بيئة الإنتاج بشكل صحيح
 */

// دالة للتحقق من الإعدادات
async function checkEnvironment() {
    console.log('بدء فحص بيئة الإنتاج...');
    
    try {
        // التحقق من الاتصال بالخادم
        const statusResponse = await fetch('/api/status');
        if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            console.log('✅ الاتصال بالخادم: ناجح');
            console.log(`📊 حالة الخادم: ${statusData.message}`);
        } else {
            console.error('❌ فشل الاتصال بالخادم');
        }
        
        // التحقق من إعدادات النطاق والجلسة
        const domainResponse = await fetch('/api/domain-check');
        if (domainResponse.ok) {
            const domainData = await domainResponse.json();
            console.log('✅ التحقق من النطاق: ناجح');
            console.log(`📊 النطاق: ${domainData.domain}`);
            console.log(`📊 البيئة: ${domainData.environment}`);
            console.log(`📊 حالة الجلسة: ${domainData.hasSession ? 'موجودة' : 'غير موجودة'}`);
        } else {
            console.error('❌ فشل التحقق من النطاق والجلسة');
        }
        
        // التحقق من متصفح المستخدم وإعدادات الكوكيز
        const browserInfo = {
            cookiesEnabled: navigator.cookieEnabled,
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform
        };
        
        console.log('📊 معلومات المتصفح:');
        console.log(`📊 نظام التشغيل: ${browserInfo.platform}`);
        console.log(`📊 الكوكيز مفعلة: ${browserInfo.cookiesEnabled ? 'نعم' : 'لا'}`);
        
        // اختبار تعيين وقراءة الكوكيز
        document.cookie = "test_cookie=1; path=/; SameSite=Lax";
        const hasCookie = document.cookie.indexOf('test_cookie=1') !== -1;
        console.log(`📊 اختبار الكوكيز: ${hasCookie ? 'ناجح' : 'فاشل'}`);
        
        return {
            serverConnected: statusResponse.ok,
            domainChecked: domainResponse.ok,
            cookiesEnabled: browserInfo.cookiesEnabled,
            cookiesWorking: hasCookie
        };
    } catch (error) {
        console.error('❌ حدث خطأ أثناء فحص البيئة:', error);
        return {
            serverConnected: false,
            domainChecked: false,
            cookiesEnabled: navigator.cookieEnabled,
            cookiesWorking: false,
            error: error.message
        };
    }
}

// دالة لمحاولة إصلاح المشكلة
async function attemptFix() {
    console.log('محاولة إصلاح مشكلة الجلسة...');
    
    try {
        // التحقق أولاً من النطاق الحالي
        const currentDomain = window.location.hostname;
        console.log(`📊 النطاق الحالي: ${currentDomain}`);
        
        // تعديل الإصلاحات حسب النطاق
        const isProductionDomain = currentDomain.includes('seift.store');
        
        if (isProductionDomain) {
            console.log('✅ تم اكتشاف نطاق إنتاج، سيتم تطبيق إصلاحات خاصة بالإنتاج');
        }
        
        // محاولة تنظيف الكوكيز القديمة
        const cookies = document.cookie.split(";");
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i];
            const eqPos = cookie.indexOf("=");
            const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
            
            // حذف الكوكي بطريقة تغطي النطاق والنطاقات الفرعية
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;`;
            
            if (isProductionDomain) {
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.seift.store;`;
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=seift.store;`;
            }
        }
        
        // تنظيف التخزين المحلي
        localStorage.removeItem('userId');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('user_logged_in');
        localStorage.removeItem('seef_auth_token');
        localStorage.removeItem('seef_user_data');
        
        // تنظيف تخزين الجلسة
        sessionStorage.clear();
        
        console.log('✅ تم تنظيف البيانات المحلية');
        
        // محاولة تهيئة جلسة جديدة
        const initResponse = await fetch('/api/status', {
            credentials: 'include',
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        });
        
        if (initResponse.ok) {
            console.log('✅ تم تهيئة جلسة جديدة');
            
            // إعادة تحميل الصفحة بعد تنظيف ذاكرة التخزين المؤقت
            if (isProductionDomain) {
                console.log('🔄 سيتم إعادة تحميل الصفحة لتطبيق الإصلاحات...');
                setTimeout(() => {
                    window.location.reload(true); // إعادة تحميل من الخادم وليس من ذاكرة التخزين المؤقت
                }, 1000);
            }
            
            return true;
        } else {
            console.error('❌ فشل تهيئة جلسة جديدة');
            return false;
        }
    } catch (error) {
        console.error('❌ حدث خطأ أثناء محاولة الإصلاح:', error);
        return false;
    }
}

// دالة رئيسية لتنفيذ الفحص والإصلاح
async function runDeploymentChecks() {
    console.log('بدء تشغيل فحوصات ما بعد النشر...');
    
    // إضافة المؤشر المرئي
    const statusDiv = document.createElement('div');
    statusDiv.style.position = 'fixed';
    statusDiv.style.bottom = '10px';
    statusDiv.style.left = '10px';
    statusDiv.style.backgroundColor = 'rgba(0,0,0,0.8)';
    statusDiv.style.color = 'white';
    statusDiv.style.padding = '15px';
    statusDiv.style.borderRadius = '5px';
    statusDiv.style.zIndex = '10000';
    statusDiv.style.direction = 'rtl';
    statusDiv.style.fontFamily = 'Arial, sans-serif';
    statusDiv.innerHTML = '<h3>جاري فحص النظام...</h3><p>يرجى الانتظار</p>';
    document.body.appendChild(statusDiv);
    
    // تنفيذ الفحص
    const checkResult = await checkEnvironment();
    
    // تحديث المؤشر المرئي
    if (checkResult.serverConnected && checkResult.domainChecked && checkResult.cookiesEnabled && checkResult.cookiesWorking) {
        statusDiv.innerHTML = '<h3 style="color: #2ecc71;">✅ النظام يعمل بشكل صحيح</h3>' +
                              '<p>يمكنك الآن تسجيل الدخول بأمان</p>' +
                              '<button id="closeCheckBtn" style="padding: 5px 10px; background: #3498db; color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 10px;">إغلاق</button>';
    } else {
        statusDiv.innerHTML = '<h3 style="color: #e74c3c;">⚠️ هناك مشكلة في النظام</h3>' +
                              '<p>نحاول إصلاح المشكلة تلقائيًا</p>' +
                              '<button id="fixBtn" style="padding: 5px 10px; background: #e67e22; color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 10px;">محاولة الإصلاح</button>';
        
        document.getElementById('fixBtn').addEventListener('click', async () => {
            statusDiv.innerHTML = '<h3>جاري محاولة الإصلاح...</h3><p>يرجى الانتظار</p>';
            
            const fixResult = await attemptFix();
            
            if (fixResult) {
                statusDiv.innerHTML = '<h3 style="color: #2ecc71;">✅ تم إصلاح المشكلة</h3>' +
                                      '<p>يرجى محاولة تسجيل الدخول الآن</p>' +
                                      '<button id="loginRedirectBtn" style="padding: 5px 10px; background: #2ecc71; color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 10px;">الذهاب إلى تسجيل الدخول</button>' +
                                      '<button id="closeFixBtn" style="padding: 5px 10px; background: #3498db; color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 10px; margin-right: 5px;">إغلاق</button>';
                
                document.getElementById('loginRedirectBtn').addEventListener('click', () => {
                    window.location.href = '/login';
                });
                
                document.getElementById('closeFixBtn').addEventListener('click', () => {
                    statusDiv.remove();
                });
            } else {
                statusDiv.innerHTML = '<h3 style="color: #e74c3c;">⚠️ لم يتم حل المشكلة</h3>' +
                                      '<p>يرجى التواصل مع الدعم الفني</p>' +
                                      '<button id="closeFailBtn" style="padding: 5px 10px; background: #3498db; color: white; border: none; border-radius: 3px; cursor: pointer; margin-top: 10px;">إغلاق</button>';
                
                document.getElementById('closeFailBtn').addEventListener('click', () => {
                    statusDiv.remove();
                });
            }
        });
    }
    
    // إضافة زر الإغلاق إذا كان كل شيء يعمل بشكل صحيح
    if (document.getElementById('closeCheckBtn')) {
        document.getElementById('closeCheckBtn').addEventListener('click', () => {
            statusDiv.remove();
        });
    }
}

// تشغيل الفحص عند تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runDeploymentChecks);
} else {
    runDeploymentChecks();
} 