محتويات الحزمة:
- index.html
- style.css
- main.js
- sw.js (Service Worker للاستخدام أوفلاين)
- vendor/chess.min.js (ملف placeholder. يجب استبداله بالمكتبة الحقيقية)
- sounds/*.mp3 (ملفات صوتية فارغة placeholder — ضع ملفاتك هنا)

خطوات سريعة لتشغيل محلياً:
1. ضع نسخة من chess.min.js داخل public/vendor/ من: https://github.com/jhlywa/chess.js/releases
2. ضع ملفات الصوت في public/sounds/ بأسماء: move.mp3, capture.mp3, gameover.mp3
3. شغّل سيرفر محلي بسيط داخل المجلد 'public':
   - باستخدام npx http-server: `npx http-server public`
   - أو باستخدام Python: `python3 -m http.server 8000` داخل مجلد public
4. افتح المتصفح في http://localhost:8080 أو http://localhost:8000
5. اضغط "ابدأ اللعبة". لتفعيل Service Worker يجب الوصول عبر http(s).

روابط سريعة لرفع المشروع:
- GitHub Pages (مباشر): https://docs.github.com/en/pages
- Netlify (سحب وإسقاط): https://app.netlify.com/drop
- Vercel (Deployment سريع): https://vercel.com/new
- Surge (نشر بسيط عبر CLI): https://surge.sh
- Google Drive / Dropbox: يمكنك رفع الملف المضغوط ومشاركته كرابط.

ملاحظات:
- استبدل vendor/chess.min.js بالمكتبة الحقيقية لتفعيل القواعد بشكل صحيح.
- ملفات الصوت الحالية placeholders. استبدلها بأصواتك المسجلة.
- إذا تريد أجهز لك نسخة تحتوي على chess.min.js فعلياً أرسل موافقة وسأعطي إرشادات تحميل أو رابط لتحميلها بنفسك.
