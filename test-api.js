// ملف لاختبار واجهات برمجة التطبيقات للرسائل
const http = require('http');

// اختبار جلب الرسائل
async function testGetMessages() {
    try {
        console.log('1. اختبار جلب الرسائل...');
        
        return new Promise((resolve, reject) => {
            const options = {
                hostname: 'localhost',
                port: 3000,
                path: '/api/messages',
                method: 'GET'
            };
            
            const req = http.request(options, (res) => {
                let data = '';
                
                res.on('data', (chunk) => {
                    data += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const responseData = JSON.parse(data);
                        
                        if (responseData.success) {
                            console.log('✓ نجح! تم استرجاع', responseData.messages.length, 'رسائل.');
                            console.log('الرسائل:', JSON.stringify(responseData.messages, null, 2));
                            resolve(responseData.messages);
                        } else {
                            console.error('✗ فشل! لم يتم استرجاع الرسائل:', responseData.message);
                            resolve([]);
                        }
                    } catch (error) {
                        console.error('✗ فشل! خطأ في تحليل البيانات:', error);
                        resolve([]);
                    }
                });
            });
            
            req.on('error', (error) => {
                console.error('✗ فشل! حدث خطأ أثناء محاولة جلب الرسائل:', error);
                resolve([]);
            });
            
            req.end();
        });
    } catch (error) {
        console.error('✗ فشل! حدث خطأ أثناء محاولة جلب الرسائل:', error);
        return [];
    }
}

// اختبار تحديث حالة رسالة
async function testUpdateMessageStatus(id) {
    try {
        console.log(`2. اختبار تحديث حالة الرسالة ${id}...`);
        
        return new Promise((resolve, reject) => {
            const data = JSON.stringify({ isRead: true });
            
            const options = {
                hostname: 'localhost',
                port: 3000,
                path: `/api/messages/${id}/read`,
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data)
                }
            };
            
            const req = http.request(options, (res) => {
                let responseData = '';
                
                res.on('data', (chunk) => {
                    responseData += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const result = JSON.parse(responseData);
                        
                        if (result.success) {
                            console.log('✓ نجح! تم تحديث حالة الرسالة.');
                            resolve(true);
                        } else {
                            console.error('✗ فشل! لم يتم تحديث حالة الرسالة:', result.message);
                            resolve(false);
                        }
                    } catch (error) {
                        console.error('✗ فشل! خطأ في تحليل البيانات:', error);
                        resolve(false);
                    }
                });
            });
            
            req.on('error', (error) => {
                console.error('✗ فشل! حدث خطأ أثناء محاولة تحديث حالة الرسالة:', error);
                resolve(false);
            });
            
            req.write(data);
            req.end();
        });
    } catch (error) {
        console.error('✗ فشل! حدث خطأ أثناء محاولة تحديث حالة الرسالة:', error);
        return false;
    }
}

// تنفيذ الاختبارات
async function runTests() {
    try {
        console.log('بدء اختبارات واجهة برمجة التطبيقات للرسائل...\n');
        
        // اختبار جلب الرسائل
        const messages = await testGetMessages();
        
        // إذا كانت هناك رسائل، اختبر تحديث حالة الرسالة الأولى
        if (messages.length > 0) {
            await testUpdateMessageStatus(messages[0].id);
            
            // التحقق من التحديث
            console.log('\n3. التحقق من نجاح التحديث...');
            const updatedMessages = await testGetMessages();
            
            if (updatedMessages.length > 0 && updatedMessages[0].isRead) {
                console.log('✓ نجح! تم تأكيد تحديث حالة الرسالة.');
            } else {
                console.error('✗ فشل! لم يتم تأكيد تحديث حالة الرسالة.');
            }
        }
        
        console.log('\nانتهت الاختبارات!');
    } catch (error) {
        console.error('حدث خطأ أثناء تنفيذ الاختبارات:', error);
    }
}

// تنفيذ الاختبارات
runTests(); 