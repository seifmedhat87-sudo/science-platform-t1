# مخطط ملفات محتوى الوحدة الأولى (SCHEMA)

يوصّف هذا الملف الشكل الفعلي لكل ملفات المحتوى المنتجة، بأسماء الحقول الحقيقية ومثال مأخوذ من الملف نفسه. كل الملفات JSON بترميز UTF-8، والنصوص عربية، وكل `pageRef` رقم أو مدى أرقام بلا حرف «ص» لأن الواجهة تضيفه.

**قاعدة ملزمة للمحمّل (loader):** الكتاب لا يطبع مفاتيح إجابة لتدريبات الوحدة، فلا يجوز عرض أي إجابة على أنها «مفتاح الكتاب». وكل ما لم يُطبع موسوم صراحة في الحقل نفسه.


## 1) ملف الدرس — `content/lessons/lesson-XX.json`

| الحقل | النوع |
| --- | --- |
| `id` | string — نفس قيمة `lessonId` (اسم بديل يسهّل على المحمّل) |
| `lessonId` | string |
| `lessonNumber` | integer — نفس قيمة `order` |
| `order` | integer |
| `durationMinutes` | integer — مجموع دقائق أقسام الدرس |
| `title` | string |
| `pageRange` | object — from, to |
| `estimatedMinutes` | integer |
| `learningObjectives` | array |
| `keyTerms` | array — عناصرها: term, definition, pageRef |
| `summary` | object — mustMemorize, mustUnderstand |
| `flashcards` | array — عناصرها: front, back, pageRef, kind (`term` للمصطلح/التعريف، `law` للقانون/الاستخدام، `experiment` للتجربة/الاستنتاج) |
| `teacherReview` | array |

## 1ب) القسم — `lesson.sections[]`

| الحقل | النوع |
| --- | --- |
| `sectionId` | string |
| `title` | string |
| `pageRef` | string |
| `durationMinutes` | integer |
| `objective` | string |
| `opener` | string |
| `steps` | array — عناصرها: title, explain, pageRef |
| `examples` | array — عناصرها: text, pageRef |
| `diagram` | object — figureId, title, description, labels, pageRef |
| `experimentCard` | null |
| `commonError` | object — wrong, right, why |
| `examPoint` | string |
| `interactiveQuestions` | array — عناصرها: question, type, options, answer, explanation, id |

```json
{
 "sectionId": "1-1-s1",
 "title": "الغلاف المائي وتوزيع الماء على الأرض",
 "pageRef": "5",
 "durationMinutes": 4,
 "objective": "أن يذكر الطالب معنى الغلاف المائي ونسب الماء المالح والمتجمد والعذب المتاح.",
 "opener": "لو نظرت إلى الأرض من الفضاء لرأيت كرة زرقاء. هذا الأزرق هو ما يميز كوكبنا عن بقية كواكب النظام الشمسي، وهو موضوع درسنا الأول.",
 "steps": [
  {
   "title": "معنى الغلاف المائي",
   "explain": "الغلاف المائي هو ما يميز الأرض عن بقية كواكب النظام الشمسي، ويشير إلى الماء الموجود في الكوكب",
   "pageRef": "5"
  },
  {
   "title": "نسبة السطح المغطى بالماء",
   "explain": "تغطي المياه حوالي 70% من سطح الكرة الأرضية، ويشكل اليابس 30% كما في الشكل 1-1",
   "pageRef": "5"
  },
  {
   "title": "الماء المالح",
   "explain": "97% من مياه الأرض في صورة سائلة في المحيطات والبحار والبحيرات المالحة، وهي غير صالحة بصورة مباشرة للاستهلاك البشري والاستخدامات الأخرى مثل الري بسبب محتواها العالي من الأملاح",
   "pageRef": "5"
  },
  {
   "title": "الماء العذب المتاح",
   "explain": "1% تقريبًا فقط متاحة كمياه عذبة في الأنهار والبحيرات والجداول والخزانات والمياه الجوفية الصالحة للاستهلاك البشري",
   "pageRef": "5"
  },
  {
   "title": "الماء المتجمد",
   "explain": "نحو 2% من المياه توجد في صورة متجمدة في القمم الجليدية والأنهار الجليدية",
   "pageRef": "5"
  }
 ],
 "examples": [
  {
   "text": "ثلاث نسب تحدد صورة الماء على الأرض: 97% ماء مالح، و2% ماء متجمد، و1% ماء عذب متاح",
   "pageRef": "5"
  }
 ],
 "diagram": {
  "figureId": "1-1",
  "title": "نسبة الماء واليابس على سطح الأرض",
  "description": "دائرة مقسمة إلى جزأين: جزء يمثل اليابس بنسبة 30% وجزء أكبر يمثل الماء بنسبة 70%، ويقارن الشكل بين مساحة الماء ومساحة اليابس على سطح الكوكب.",
  "labels": [
   "30% يابس",
   "70% ماء"
  ],
  "pageRef": "5"
 },
 "experimentCard": null,
 "commonError": {
  "wrong": "يظن بعض الطلاب أن كل ماء الأرض صالح للشرب لأن الماء يغطي 70% من السطح",
  "right": "المتاح عذبًا نحو 1% فقط، أما 97% فمالح و2% متجمد",
  "why": "لأن الماء المالح غير صالح مباشرة للاستهلاك البشري ولا للري بسبب محتواه العالي من الأملاح (ص5)"
 },
 "examPoint": "النسب الثلاث (97% مالح، 2% متجمد، 1% عذب متاح) ونسبة الغطاء المائي 70% أرقام مطبوعة في ص5 وكثيرًا ما تُسأل كما هي.",
 "interactiveQuestions": [
  {
   "q
… (اقتُصر المثال)
```


## 1ج) خطوة الشرح — `section.steps[]`

| الحقل | النوع |
| --- | --- |
| `title` | string |
| `explain` | string |
| `pageRef` | string |

```json
{
 "title": "معنى الغلاف المائي",
 "explain": "الغلاف المائي هو ما يميز الأرض عن بقية كواكب النظام الشمسي، ويشير إلى الماء الموجود في الكوكب",
 "pageRef": "5"
}
```


## 1د) السؤال التفاعلي — `section.interactiveQuestions[]`

| الحقل | النوع |
| --- | --- |
| `question` | string |
| `type` | string |
| `options` | array |
| `answer` | string |
| `explanation` | string |
| `id` | string |

```json
{
 "question": "إذا كانت المياه تغطي 70% من سطح الأرض، فما نسبة اليابس؟",
 "type": "mcq",
 "options": [
  "20%",
  "30%",
  "40%",
  "70%"
 ],
 "answer": "30%",
 "explanation": "الشكل 1-1 في ص5 يقسم سطح الأرض إلى 70% ماء و30% يابس، ومجموع النسبتين 100%.",
 "id": "q-u01-l01-p01-01"
}
```


## 2) مخطط السبورة — `content/whiteboard-videos/<lessonId>-sN.json`

| الحقل | النوع |
| --- | --- |
| `videoId` | string |
| `lessonId` | string |
| `sectionId` | string |
| `title` | string |
| `estimatedDuration` | integer |
| `audioFile` | string |
| `learningGoal` | string |
| `boardStyle` | object — background, penColor, accentColor, font, rtl |
| `timeline` | array — عناصرها: time, type, text, position, duration |

```json
{
 "videoId": "u01_l01_p01_whiteboard",
 "lessonId": "1-1",
 "sectionId": "1-1-s1",
 "title": "الغلاف المائي وتوزيع الماء على الأرض",
 "estimatedDuration": 85,
 "audioFile": "/audio/u01_l01_p01.mp3",
 "learningGoal": "يوضح معنى الغلاف المائي ونسب الماء واليابس والعذب",
 "boardStyle": {
  "background": "white",
  "penColor": "#1E40AF",
  "accentColor": "#F59E0B",
  "font": "Cairo",
  "rtl": true
 }
}
```


## 2ب) حدث في الـ timeline

| الحقل | النوع |
| --- | --- |
| `time` | integer |
| `type` | string |
| `text` | string |
| `position` | object — x, y |
| `duration` | integer |

```json
{
 "time": 0,
 "type": "write_text",
 "text": "الغلاف المائي",
 "position": {
  "x": 80,
  "y": 60
 },
 "duration": 3
}
```


أنواع الأحداث الـ15: `write_text, draw_shape, draw_arrow, highlight, erase, zoom, show_image, show_experiment_step, show_question, pause_for_thinking, show_result, compare, label, draw_table, reveal_answer`. لا يزيد عدد العناصر الحية على 4 في أي لحظة، و`show_question` يحمل `questionId` من أسئلة الدرس.


## 3) النشاط المطبوع — `content/experiments.json` ← `experiments[]`

| الحقل | النوع |
| --- | --- |
| `id` | string |
| `lessonId` | string |
| `sectionId` | string |
| `label` | string |
| `title` | string |
| `pageRef` | string |
| `sourceType` | string |
| `goal` | string |
| `printedMaterials` | array |
| `tools` | array — عناصرها: id, name, icon, description |
| `steps` | array — عناصرها: id, order, instruction, expectedAction, feedbackCorrect, feedbackWrong |
| `expectedObservation` | string |
| `conclusion` | string |
| `printedReference` | object — page, heading, rows, footnote, note |
| `safetyNotes` | array |
| `whatIfQuestions` | array — عناصرها: question, answer, explanation |
| `whiteboardTimeline` | array — عناصرها: time, type, text, position, duration |

```json
{
 "id": "exp-u01-l02-01",
 "lessonId": "lesson-02",
 "sectionId": "2-1-s5",
 "label": "نشاط",
 "title": "نشاط: قياس اختلاف الرقم الهيدروجيني pH في عينات مختلفة من المياه",
 "pageRef": "12-13",
 "sourceType": "نشاط مطبوع في الكتاب",
 "goal": "قياس الرقم الهيدروجيني لعينات مياه مختلفة (مياه بحر، مياه نهر، مياه آبار) ومقارنتها."
}
```


## 4) النشاط البحثي — `experiments.json` ← `researchActivities[]`

| الحقل | النوع |
| --- | --- |
| `id` | string |
| `lessonId` | string |
| `sectionId` | string |
| `title` | string |
| `pageRef` | string |
| `type` | string |
| `printedTask` | string |
| `deliverable` | string |
| `teacherNote` | string |

```json
{
 "id": "res-u01-l01-01",
 "lessonId": "lesson-01",
 "sectionId": "1-1-s3",
 "title": "نشاط بحثي: أدوات وقياسات الأرصاد الجوية",
 "pageRef": "6",
 "type": "بحث مكتبي — ليس تجربة",
 "printedTask": "البحث عن أدوات وقياسات الأرصاد الجوية المستخدمة لقياس كميات الأمطار السنوية، وكيف يتنبأ العلماء بالتغيرات المستقبلية في دورة الماء.",
 "deliverable": "تقرير قصير يجمع الأدوات ووحدة القياس لكل أداة، مع مصدر لكل معلومة.",
 "teacherNote": "الكتاب يطلب البحث ولا يطبع إجابة."
}
```


## 5) سؤال في البنك — `content/questions.json` ← `questions[]`

| الحقل | النوع |
| --- | --- |
| `id` | string |
| `lessonId` | string |
| `sectionId` | string |
| `type` | string |
| `difficulty` | string |
| `question` | string |
| `options` | array |
| `answer` | string |
| `explanation` | string |
| `pageRef` | string |
| `source` | string |
| `index` | integer |
| `skill` | string |
| `feedbackCorrect` | string |
| `feedbackWrong` | string |
| `examImportance` | string |
| `tags` | array |

```json
{
 "id": "q-1-1-x01",
 "lessonId": "1-1",
 "sectionId": "1-1-s1",
 "type": "mcq",
 "difficulty": "easy",
 "question": "ما النسبة التقريبية لمساحة الماء من سطح الأرض؟",
 "options": [
  "30%",
  "50%",
  "70%",
  "97%"
 ],
 "answer": "70%",
 "explanation": "الشكل 1-1 ص5: 70% ماء و30% يابس.",
 "pageRef": "5",
 "source": "مشتق من محتوى الكتاب",
 "index": 1,
 "skill": "تذكر",
 "feedbackCorrect": "إجابة صحيحة: الشكل 1-1 ص5: 70% ماء و30% يابس.",
 "feedbackWrong": "راجع الصفحة ص5 ثم أعد المحاولة.",
 "examImportance": "أساسي",
 "tags": [
  "1-1",
  "1-1-s1",
  "mcq",
  "easy",
  "تذكر"
 ]
}
```


قيم `type`: `mcq, true_false, fill_blank, short_answer, calculation, ordering`. قيم `difficulty`: `easy, medium, hard`. قيم `skill`: `تذكر, فهم, تطبيق, تحليل`. و`options` تكون `null` لغير الاختيار من متعدد.


## 6) اختبار — `content/exams.json` (نموذج `lessonExams[]`)

| الحقل | النوع |
| --- | --- |
| `title` | string |
| `description` | string |
| `durationMinutes` | integer |
| `questionCount` | integer |
| `totalMarks` | integer |
| `questions` | array — عناصرها: order, questionId, marks, lessonId, sectionId, difficulty, skill |

```json
{
 "title": "اختبار بعد الدرس 1-1",
 "description": "عشرة أسئلة بعد الدرس، 10 دقائق، تغذية راجعة لكل سؤال.",
 "durationMinutes": 10,
 "questionCount": 10,
 "totalMarks": 10
}
```


مفاتيح `exams.json` الأخرى: `sectionQuizzes` (53)، `unitExam` (40 سؤالًا/45 دقيقة)، `mockExam` (بزيادة `revealAnswersAfterSubmit: true`)، `retryWrongOnly`، `giftedChallenge` (20 سؤالًا تحليل)، و`meta` (نظام الدرجات وقواعد التغذية الراجعة ومنطق اقتراح المراجعة).


## 7) النص الصوتي — `content/audio-scripts/<videoId>.txt`

ملف نصي (ليس JSON) بستة أسطر مفاتيح:

```text
file: /audio/u01_l01_p01.mp3
title: ...
duration: 85s
script: ...
on_screen_text: ...
interactive_question: ...
```

اسم الملف يطابق `videoId` في مخطط السبورة.


## 8) الفهارس وملفات الوحدة

- `content/units.json`: `[{id, title, order, description, source, status}]`
- `content/lessons/index.json`: `[{id, title, order, pageRange, sectionCount, source, status}]`
- `content/whiteboard-videos/index.json`: `[{videoId, lessonId, sectionId, title, audioFile}]`
- `content/audio-scripts/index.json`: `[{videoId, lessonId, sectionId, title, audioFile, scriptFile, durationSeconds}]`


## 9) الأشكال — `public/figures/figures.json`

`{meta, figures:[{figureId, bookLabel, page, sectionId, caption, description, needsTeacherReview, svg, note?}]}`. الحقل `svg` مسار نسبي داخل `public/figures/` أو `null`.

## 10) سكربتات السبورة بصيغة الموجز — `content/whiteboard-scripts/u01_lXX_pYY.json`

| الحقل | النوع |
| --- | --- |
| `videoId` | string — `u01_lXX_pYY_whiteboard` |
| `lessonId` / `sectionId` | string |
| `title` | string |
| `estimatedDuration` | integer — ثوانٍ |
| `audioFile` | string — `/audio/u01_lXX_pYY.mp3` |
| `learningGoal` | string |
| `boardStyle` | object — background, penColor, accentColor, font, rtl |
| `eventTypes` | array — أنواع الأحداث المستخدمة في الملف |
| `note` | string — ملاحظة تحريرية |
| `timeline` | array — كل حدث: `time`, `type`, وحقول النوع |

أنواع الأحداث المستخدمة مأخوذة من قائمة الموجز الخمسة عشر: `write_text`, `draw_shape`, `draw_arrow`, `highlight`, `erase`, `show_question`, `pause_for_thinking`, `reveal_answer`. والمخطط الأوسع (15 نوعًا مع `zoom` و`show_image` و`show_experiment_step` و`show_result` و`compare` و`label` و`draw_table`) يبقى في `content/whiteboard-videos/`.

## 11) أدوات تحويل النص إلى كلام — `tools/tts/`

| الملف | الغرض |
| --- | --- |
| `README.md` | مقارنة محركات TTS العربية (Piper، XTTS v2، OpenVoice V2، Kokoro، eSpeak NG) + التوصية + التثبيت على Linux وWindows + نصائح وضوح النطق |
| `requirements.txt` | حزم بايثون المطلوبة |
| `synthesize.py` | يقرأ السكربتات الستة المفاتيح ويحوّل وقفات `(وقفة)` إلى صمت زمني، ويولّد MP3 ويكتب `public/audio/audio-manifest.json` |

## 12) رسوم SVG — `public/figures/lesson-diagrams/`

شكل واحد لكل شكل مطبوع في الوحدة (`fig-01.svg` … `fig-54.svg`)، وحقل `svg` في `public/figures/figures.json` يشير إلى مساره. الرسم تخطيطي مبسّط، وتسمياته مأخوذة من وصف الشكل المطبوع وتعليقه، وليس نسخًا فنيًا للصورة المطبوعة.
