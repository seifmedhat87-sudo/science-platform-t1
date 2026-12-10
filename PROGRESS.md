# حالة المشروع

آخر تحديث: 10 ديسمبر 2026 — نسخة ما قبل المحتوى.

## منجز

### المنصة
- [x] Next.js 15 App Router + TypeScript + Tailwind + shadcn/ui (Radix) + Framer Motion + Lucide + Recharts + Zustand + React Hook Form + Zod.
- [x] RTL افتراضي (`<html lang="ar" dir="rtl">`)، خط Cairo، وضع فاتح/داكن، تخطيط متجاوب 390/768/1280.
- [x] 14 مسارًا: login, student, lesson, whiteboard, experiments, experiment detail, flashcards, quiz, results, review, progress, teacher, teacher/experiments, admin.
- [x] AppShell مع تنقل حسب الدور، قائمة جوال، وحماية دور بسيطة.

### مشغّل اللوحة
- [x] `WhiteboardPlayer`, `BoardCanvas`, `TimelineRenderer`, `AudioSyncController`, `InteractivePause`, `WhiteboardControls`.
- [x] `lib/whiteboard/{types,timeline,renderer,sync}.ts` — منطق نقي بلا DOM.
- [x] 15 نوع حدث: write_text, draw_shape, draw_arrow, highlight, erase, zoom, show_image, show_experiment_step, show_question, pause_for_thinking, show_result, compare, label, draw_table, reveal_answer.
- [x] تشغيل/إيقاف/تقديم/سرعة، تكبير، RTL، تايم لاين قابل للنقر.
- [x] الصوت يتوقف عند السؤال/التفكير ويكمل من نفس اللحظة بعد الإجابة (مع تصحيح انحراف > 0.35ث).
- [x] تايم لاين عينة يستخدم كل الأنواع، وكل نص فيه `SAMPLE_NOT_CONTENT`.

### التجارب
- [x] المكوّنات الثمانية المطلوبة.
- [x] اختيار أدوات، ترتيب خطوات، تحقق فوري، حفظ تقدّم محلي، ملاحظة الطالب، مقارنة مع المتوقع، كشف الاستنتاج بعد المحاولة فقط.
- [x] `lib/experiments/{scoring,validation,types}.ts` مع تسامح عربي (تشكيل/همزات/تاء مربوطة).

### البيانات والمنطق
- [x] `calculateScore`, `calculateProgress`, `extractWeakPoints`, `recommendReview`, `awardBadges` + 62 اختبار Vitest.
- [x] 7 ترحيلات Supabase مع RLS لكل دور و13+ جدولًا مطلوبًا.
- [x] `.env.example`، `scripts/seed.mjs` (هيكل)، ومحمّل محتوى دفاعي.

### الأدوات والتوثيق
- [x] `tools/tts/`: مقارنة 4 محرّكات، سكربت Python كامل (WAV→MP3، مانيفست، تخطي غير المتغير)، requirements، تثبيت Windows/Linux، عتاد، نصائح وضوح.
- [x] README (تشغيل/نشر/دليلان مختصران) وPROGRESS.

### التحقق
- [x] `npm test` — 62 اختبارًا ناجحًا.
- [x] `npm run build` — نجح.
- [x] لقطات 390px و1280px للواجهة والمشغّل (مرفقة في التقرير).

## محجوب على كتاب المصدر

لا يُكتب أي منها قبل قراءة الصفحات. المحمّل يقرأ من `content/` فقط.

| المسار | ما ينقص |
| --- | --- |
| `content/analysis.md` | تحليل الوحدة: عناوين الدروس، أرقام الصفحات، التجارب، الأسئلة، مراجع الصور |
| `content/units.json` | `id, title, description, order, grade, term, lessonIds, source{page,locator,edition,verification}` |
| `content/lessons/*.json` | `id, unitId, title, summary, order, estimatedMinutes, learningGoals[], sections[], experimentIds[], examId, source` |
| `sections[]` | `id, title, order, kind, videoId, audioFileId, source.page` |
| `content/questions.json` | `type, prompt, choices[], correctAnswer, explanation, difficulty, points, tags[], source.page` |
| `content/exams.json` | `title, kind, questionIds[], durationMinutes, passingPercent, revealAnswers` |
| `content/experiments.json` | `goal, safetyLevel, safetyNotes[], tools[], steps[] (requiredToolIds, expectedObservation), expectedObservation, observationKeywords[], conclusion, source.page` |
| `content/whiteboard-videos/*.json` | تايم لاين كامل: `videoId, lessonId, sectionId, title, estimatedDuration, audioFile, learningGoal, boardStyle, timeline[]` |
| `content/audio-scripts/*.txt` | نص كل قسم + `# lessonId/# sectionId` |
| `public/figures/*` | صور الدروس والأدوات من الكتاب |
| `public/audio/*.mp3` + المانيفست | ناتج TTS بعد كتابة النصوص |

**لا شيء منها مكتوب الآن.** كل الملفات موجودة كفهارس فارغة.

## يحتاج مراجعة معلّم

1. مطابقة كل صف بصفحته: `source.page` و`source.locator` و`verification=verified`.
2. صياغة الأسئلة وربطها بالقسم، وتحديد `tags` المستخدمة في نقاط الضعف.
3. تعليمات السلامة لكل تجربة، خصوصًا `safetyLevel=medium/high`.
4. الملاحظة المتوقعة والكلمات المفتاحية: يجب أن تقبل صياغات الطلاب المختلفة.
5. سماع كل ملف صوتي قبل النشر، وتأكيد النطق.
6. مراجعة التايم لاينات: توقيت الأحداث، ومطابقة الصوت للوحة.

## التالي

- [ ] استقبال zip المحتوى وربطه (المسارات جاهزة، لا تغيير كود).
- [ ] تشغيل TTS على النصوص وكتابة المانيفست.
- [ ] واجهة إجابة لـ ordering/matching.
- [ ] كتابة الشارات إلى `user_badges` من الخادم بعد التصحيح.
- [ ] ربط المصادقة الحقيقية وتفعيل RLS في التطبيق.
- [ ] توليد تايم لاين تلقائيًا من النص؟ (يحتاج قرارًا بشريًا).

## دمج محتوى الوحدة الأولى (content merge)

- الحالة: مدمج ويعمل. `npm run build` ✓ و`npm test` ✓ (69 اختبارًا).
- الطبقة: `lib/content/adapters.ts` يحوّل أشكال الحزمة (`content/SCHEMA.md`) إلى أنواع المنصة، و`lib/content/load.ts` يقرأ الملفات ويربطها. لا يُعاد كتابة أي ملف محتوى.
- المقروء فعليًا: 1 وحدة، 10 دروس، 53 قسمًا، 300 سؤال، 66 اختبارًا، 53 لوحة، 54 شكلًا، تجربتان، 4 أنشطة بحثية، بطاقتا نشاط.
- الصوت: المشغّل يقرأ `/audio/<videoId>.mp3` ويعرض «الصوت غير متاح بعد» عند غياب الملف؛ `public/audio/audio-manifest.json` يُقرأ عند وجوده (لم تُولَّد الملفات بعد).
- المتبقي: توليد MP3، وواجهة ترتيب العناصر في أسئلة `ordering` (تعمل كاختيار ترتيب بالنقر الآن)، وعرض مرجع الصفحة داخل صفحة النتيجة، والأشكال التي تحمل `needsTeacherReview` (لا يوجد منها في الحزمة الحالية).
