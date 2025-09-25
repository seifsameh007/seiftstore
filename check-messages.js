const mongoose = require('mongoose');
const Message = require('./models/Message');

async function checkMessages() {
  try {
    // الاتصال بقاعدة البيانات
    await mongoose.connect('mongodb+srv://sportsmutch:WRNCjnWUxAmdJmSp@dataaaaa.ntmr85q.mongodb.net/?retryWrites=true&w=majority&appName=dataaaaa');
    console.log('تم الاتصال بقاعدة البيانات MongoDB');

    // البحث عن جميع الرسائل
    const messages = await Message.find().sort({ createdAt: -1 });
    
    console.log(`عدد الرسائل الموجودة في قاعدة البيانات: ${messages.length}`);
    
    if (messages.length > 0) {
      messages.forEach((msg, index) => {
        console.log(`رسالة #${index + 1}:`);
        console.log(`- الاسم: ${msg.name}`);
        console.log(`- البريد: ${msg.email}`);
        console.log(`- الهاتف: ${msg.phone}`);
        console.log(`- الخدمة: ${msg.service}`);
        console.log(`- المعرف: ${msg._id}`);
        console.log(`- تاريخ الإنشاء: ${msg.createdAt}`);
        console.log(`- حالة القراءة: ${msg.isRead ? 'مقروءة' : 'غير مقروءة'}`);
        console.log('-----------------------------');
      });
    } else {
      console.log('لا توجد رسائل في قاعدة البيانات!');
    }

    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('تم إغلاق الاتصال بقاعدة البيانات');
  } catch (error) {
    console.error('حدث خطأ:', error);
  }
}

// تنفيذ الدالة
checkMessages(); 