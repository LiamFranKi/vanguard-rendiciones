const webpush = require('web-push');

console.log('Generando VAPID keys para Push Notifications...\n');

const vapidKeys = webpush.generateVAPIDKeys();

console.log('✅ VAPID Keys generadas:\n');
console.log('VAPID_PUBLIC_KEY=' + vapidKeys.publicKey);
console.log('\nVAPID_PRIVATE_KEY=' + vapidKeys.privateKey);
console.log('\n📝 Copia estas keys y agrégalas a tu archivo .env\n');
console.log('VAPID_EMAIL=mailto:admin@sistema-rendiciones.com\n');

