// ملف اختبار لإنشاء رسالة اختبار
const fs = require('fs');
const path = require('path');

// رسالة الاختبار
const testMessage = {
    name: "اختبار",
    email: "test@example.com",
    phone: "0123456789",
    service: "تابلت",
    message: "هذه رسالة اختبار لضمان عمل النظام بشكل صحيح",
    date: new Date().toISOString(),
    isRead: false
};

// مسار ملف السجل
const logDir = path.join(__dirname, 'logs');
const contactLogFile = path.join(logDir, 'contacts.log');

// التأكد من وجود مجلد السجلات
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
}

// كتابة رسالة الاختبار
fs.writeFileSync(contactLogFile, JSON.stringify(testMessage) + '\n');

console.log('تم إنشاء رسالة اختبار بنجاح!'); 