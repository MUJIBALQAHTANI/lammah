# لمّة معجب

[حجرة ورقة مقص](https://mujibalqahtani.github.io/lammah/) · [ساحة الديدان](https://mujibalqahtani.github.io/lammah/worms/)

تعرض GitHub Pages اللعبة، ويدير سيرفر Node.js واحد على OVH الجولات والاتصال بين اللاعبين. تستخدم اللعبتان WebSocket مشفّرًا مع رجوع مؤقت إلى HTTPS عند انقطاع الاتصال. تعمل اللعبة داخل حاوية بلا شبكة، وتتصل بها بوابة Caddy عبر مقبس Unix. تخزن SQLite الجولات في الذاكرة حتى إعادة تشغيل السيرفر.

للتطوير المحلي استخدم Node.js 24 وشغّل الأوامر التالية، ثم افتح http://127.0.0.1:3211/lammah/

```sh
npm ci
npm run build
python3 -m http.server 3211 --bind 127.0.0.1 -d dist/lammah/.. &
DEV_ORIGIN=http://127.0.0.1:3211 npm start
```

يتلقى السيرفر بصمة مفتاح الليدر من متغير البيئة `LEADER_HASH`. لا تضع المفتاح أو رابط الإدارة في المستودع.
