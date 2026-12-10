# منصة العلوم — نسخة ما قبل المحتوى

منصة تعلّم علوم (المنهج المصري، عربي RTL) مبنية على Next.js App Router + TypeScript.
هذه النسخة تحتوي **كل البنية والكود** ولا تحتوي **أي محتوى علمي**، لأن كتاب المصدر لم يصل بعد.

- لا دروس، لا أسئلة، لا تجارب، لا أمثلة مُخترعة.
- كل جداول المحتوى فارغة، والعينة الوحيدة موسومة `SAMPLE_NOT_CONTENT`.
- كل شاشة تحتاج كتابًا تعرض حالة فارغة عربية واضحة مع شكل البيانات المتوقع.

## المتطلبات

- Node.js 20+ (اختُبرت على 22)
- npm 10+
- (اختياري) Supabase CLI أو psql لتنفيذ الترحيلات
- (اختياري) Python 3.10+ وffmpeg لأدوات TTS

## التشغيل المحلي

```bash
npm install
cp .env.example .env.local   # املأ القيم عند ربط Supabase
npm run dev                  # http://localhost:3000
```

الحساب تجريبي: صفحة `/login` تختار الدور (طالب/معلّم/مسؤول) وتحفظ جلسة محلية في المتصفح.
لا كلمات مرور ولا مصادقة حقيقية قبل ربط Supabase.

```bash
npm test          # 62 اختبار Vitest
npm run build     # بناء إنتاجي
npm run start     # تشغيل البناء
npm run typecheck # tsc --noEmit
```

## البنية

```
app/
  layout.tsx                 RTL + خط Cairo + الوضع الفاتح/الداكن
  login/page.tsx
  student/                   لوحة الطالب وكل مسارات التعلّم
  teacher/                   واجهة المعلّم
  admin/                     لوحة المسؤول
components/
  ui/                        مكوّنات shadcn/ui (Radix + CVA)
  layout/                    AppShell، التنقل، الوضع الليلي
  whiteboard/                WhiteboardPlayer, BoardCanvas, TimelineRenderer,
                             AudioSyncController, InteractivePause, WhiteboardControls
  experiments/               ExperimentCard, ExperimentSimulator, LabToolsPanel,
                             ExperimentStep, ObservationInput, ConclusionReveal,
                             SafetyNotice, ExperimentWhiteboard, ExperimentQuiz
  shared/                    حالات فارغة، بطاقات إحصاء، تنبيه المحتوى
lib/
  whiteboard/                types, timeline, renderer, sync
  experiments/               types, scoring, validation
  learning/                  calculateScore, calculateProgress, extractWeakPoints,
                             recommendReview, awardBadges
  content/                   الأنواع + العينات + محمّل ملفات content/
  session/                   جلسة تجريبية + تخزين التقدّم والمحاولات
supabase/migrations/         7 ملفات SQL مع RLS لكل دور
content/                     مجلد إسقاط المحتوى (فارغ الآن)
tools/tts/                   توليد الصوت العربي + المقارنة
scripts/seed.mjs             هيكل زرع قاعدة البيانات
tests/                       اختبارات الوحدة
```

## المحتوى: أين يوضع

| المسار | الشكل |
| --- | --- |
| `content/units.json` | `Unit[]` |
| `content/lessons/*.json` | درس واحد يحتوي `sections[]` |
| `content/experiments.json` | `Experiment[]` |
| `content/questions.json` | `Question[]` |
| `content/exams.json` | `Exam[]` |
| `content/whiteboard-videos/*.json` | `WhiteboardTimeline` |
| `content/audio-scripts/*.txt` | نص صوتي + بيانات وصفية |
| `public/audio/audio-manifest.json` | يكتبه `tools/tts` |
| `public/figures/lesson-diagrams/` | صور الدروس |
| `public/figures/experiment-tools/` | صور الأدوات |

الأنواع الكاملة في `lib/content/types.ts` و`lib/whiteboard/types.ts` و`lib/experiments/types.ts`.
المحمّل `lib/content/load.ts` يتسامح مع الملفات الناقصة أو التالفة: يعيد مصفوفة فارغة
وتحذيرًا، ولا يُسقط الصفحة.

## قاعدة البيانات

```bash
# نفّذ الملفات بالترتيب
psql "$DATABASE_URL" -f supabase/migrations/0001_extensions_and_types.sql
# ... حتى 0007_rls_policies.sql

node --env-file=.env.local scripts/seed.mjs --dry-run
node --env-file=.env.local scripts/seed.mjs
```

الأدوار: طالب يقرأ المنشور فقط، معلّم يقرأ الكل ويقرأ أعمال طلابه، مسؤول كل شيء.
الدور لا يُقرأ من بيانات التسجيل (منع رفع الصلاحية).

## الصوت

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r tools/tts/requirements.txt
python tools/tts/generate_audio.py --dry-run
python tools/tts/generate_audio.py --voice tools/tts/voices/ar_JO-kareem-medium.onnx
```

المقارنة الكاملة بين Piper وXTTS v2 وOpenVoice وChatterbox في `tools/tts/README.md`.

## النشر

1. اربط المستودع بـ Vercel أو أي خادم Node.
2. أضف متغيرات `.env.example` في إعدادات المنصة.
3. الصفحات التي تقرأ `content/` تستخدم `dynamic = "force-dynamic"`، لذا تحتاج خادم Node
   (لا `output: export`). على Vercel يعمل ذلك افتراضيًا.
4. نفّذ ترحيلات Supabase ثم `scripts/seed.mjs`.
5. أضف المحتوى ثم أعد النشر (أو أعد التشغيل).

## دليل المعلّم المختصر

1. سجّل الدخول كـ **معلّم** من `/login`.
2. `/teacher` يعرض جاهزية المحتوى: عدد الوحدات والدروس والتجارب والأسئلة وملفات الصوت.
3. `/teacher/experiments` يعرض التجارب ونواقص كل تجربة قبل النشر.
4. لا يمكن نشر صف قبل `source.verification = "verified"` ومراجعة بشرية.

## دليل الطالب المختصر

1. سجّل الدخول كـ **طالب**.
2. `/student` لوحة التقدّم وروابط سريعة.
3. الدرس: أقسام + لوحة شرح + بطاقات + اختبار.
4. التجربة: اختر الأدوات، رتّب الخطوات، اكتب ملاحظتك، ثم يظهر الاستنتاج بعد المحاولة.
5. النتيجة: نسبة، أداء حسب الصعوبة، نقاط ضعف، ومراجعة مقترحة.

## حدود معروفة

- المصادقة تجريبية (Zustand + localStorage) حتى ربط Supabase.
- الأسئلة من نوع `ordering` و`matching` لها منطق تصحيح واختبارات، لكن واجهة الإجابة ما زالت TODO.
- الشارات تُحسب بدالة `awardBadges` لكن لا تُكتب إلى قاعدة البيانات بعد.
- الرسوم البيانية في `/student/progress` تعرض أصفارًا موسومة SAMPLE حتى تصل بيانات حقيقية.
