# content/

هذا المجلد هو المكان الوحيد الذي يدخل منه محتوى المنهج. لا يكتب أي محتوى علمي داخل الكود.

## البنية

```
content/
  analysis.md                 تحليل الوحدة (نص حر) — يكتبه وكيل المحتوى
  units.json                  مصفوفة وحدات
  lessons/
    index.json                مصفوفة دروس (اختياري) — أو ملف لكل درس
    lesson-01.json            درس واحد، ويحتوي على sections
  experiments.json            مصفوفة تجارب
  questions.json              مصفوفة أسئلة
  exams.json                  مصفوفة اختبارات
  whiteboard-videos/
    index.json                مصفوفة تايم لاينات (اختياري) — أو ملف لكل فيديو
    lesson-01-section-01.json تايم لاين واحد
  audio-scripts/
    index.json                فهرس النصوص الصوتية
    lesson-01-section-01.txt  نص صوتي يقرأه tools/tts/generate_audio.py
```

الصور في `public/figures/lesson-diagrams/` و`public/figures/experiment-tools/`،
والصوت في `public/audio/` مع `public/audio/audio-manifest.json`.

## قواعد

- كل ملف JSON يُقرأ بـ `lib/content/load.ts`. أي ملف ناقص أو تالف لا يوقف الصفحة: يعطي مصفوفة فارغة وتحذيرًا.
- كل صف يحتاج `id` و`title` على الأقل. الحقول الناقصة تُملأ بقيم افتراضية آمنة.
- كل صف محتوى يحتاج `source` (رقم الصفحة، الموضع، حالة التوثيق) و`status`.
- لا يُنشر أي صف بحالة `published` قبل `source.verification = "verified"`.
- الأمثلة الوحيدة المسموحة هي صفوف `SAMPLE_NOT_CONTENT` في `lib/content/data/`، ولا تُقرأ من هنا.

## الشكل الكامل

الأنواع في `lib/content/types.ts`، وشكل تايم لاين اللوحة في `lib/whiteboard/types.ts`،
وشكل التجربة في `lib/experiments/types.ts`.
