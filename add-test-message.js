const mongoose = require('mongoose');
const Message = require('./models/Message');

async function addTestMessage() {
  try {
    // الاتصال بقاعدة البيانات
    await mongoose.connect('mongodb+srv://sportsmutch:WRNCjnWUxAmdJmSp@dataaaaa.ntmr85q.mongodb.net/?retryWrites=true&w=majority&appName=dataaaaa');
    console.log('تم الاتصال بقاعدة البيانات MongoDB');

    // إنشاء رسالة تجريبية
    const testMessage = new Message({
      name: 'مستخدم تجريبي',
      email: 'test@example.com',
      phone: '01234567890',
      service: 'تابلت',
      message: 'هذه رسالة تجريبية للتأكد من عمل النظام'
    });

    // حفظ الرسالة
    await testMessage.save();
    console.log('تم إضافة رسالة تجريبية بنجاح');
    console.log('معرف الرسالة:', testMessage._id);

    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('تم إغلاق الاتصال بقاعدة البيانات');
  } catch (error) {
    console.error('حدث خطأ:', error);
  }
}

// تنفيذ الدالة
addTestMessage(); 