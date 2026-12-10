# أدوات تحويل النص إلى كلام (TTS) — العربية

هذه الأداة تقرأ نصوص الدروس من `content/audio-scripts/` وتنتج MP3 في
`public/audio/` مع `audio-manifest.json` الذي تقرأه المنصة.

**لا تكتب الأداة أي نص.** النص يأتي من كتاب المصدر عبر وكيل المحتوى.

## مقارنة الخيارات مفتوحة المصدر (آخر تحقق: ديسمبر 2026)

| الخيار | دعم العربية | الجودة | تشغيل محلي | المتطلبات | الترخيص | التوصية |
| --- | --- | --- | --- | --- | --- | --- |
| **Piper** | نعم — أصوات عربية مثل `ar_JO-kareem-medium` | جيدة وواضحة، مناسبة للشرح التعليمي | نعم، CPU فقط | Python 3.10+، onnxruntime، ~100–200MB لكل صوت | MIT | **الافتراضي.** أسرع وأخف، وينتج بلا إنترنت |
| **Coqui XTTS v2** | نعم — ضمن 17 لغة | عالية، ويدعم استنساخ صوت المعلّم | نعم | GPU 6–8GB، ~2GB أوزان، Python | CPML — **غير تجاري** | جودة أعلى إذا كان الاستخدام غير تجاري وتوفر GPU |
| **OpenVoice V2** | لا — الإنجليزية والإسبانية والفرنسية والصينية واليابانية والكورية فقط | عالية داخل لغاتها | نعم | GPU، ~2GB | MIT للكود، CC BY-NC 4.0 للأوزان | لا يصلح للعربية |
| **Chatterbox Multilingual (Resemble AI)** | نعم — نموذج متعدد اللغات | عالية، مع تحكم في الانفعال | نعم | GPU 8GB+، ~2GB | MIT (الكود والأوزان) | بديل جديد؛ المستودع أُعلن متوقفًا عن الصيانة في أغسطس 2026، فاختبره قبل الاعتماد عليه |

المصادر:
- Piper: <https://github.com/rhasspy/piper> — أصوات: <https://piperhub.org/model/kareem-arabic-jo-medium/>
- Coqui XTTS v2: <https://github.com/coqui-ai/TTS> (رخصة CPML)
- OpenVoice: <https://github.com/myshell-ai/OpenVoice>
- Chatterbox: <https://github.com/resemble-ai/chatterbox>

> راجع الرخصة بنفسك قبل الاستخدام التجاري. XTTS وOpenVoice ليسا خيارًا تجاريًا مجانيًا.

## القرار لهذه المنصة

- **Piper** لتوليد كل الدروس على جهاز عادي بدون إنترنت، ورخصته MIT تسمح بالاستخدام المدرسي والتجاري.
- **XTTS v2** اختياري إذا أردت صوتًا أقرب للمعلّم واستخدامك غير تجاري.
- الأداة تدعم المحرّكين، والافتراضي Piper.

## التثبيت

### Linux (Ubuntu/Debian)

```bash
sudo apt update && sudo apt install -y python3 python3-venv ffmpeg
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r tools/tts/requirements.txt

# صوت عربي لـ Piper (مثال)
mkdir -p tools/tts/voices
# نزّل ar_JO-kareem-medium.onnx و .onnx.json من صفحة الأصوات إلى المجلد
```

### Windows (PowerShell)

```powershell
winget install Python.Python.3.12
winget install Gyan.FFmpeg
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r tools\tts\requirements.txt
```

### XTTS (اختياري)

```bash
pip install TTS
python tools/tts/generate_audio.py --engine xtts --speaker-wav voices/teacher.wav
```

## الاستخدام

```bash
# معاينة بدون توليد
python tools/tts/generate_audio.py --dry-run

# توليد الكل
python tools/tts/generate_audio.py --voice tools/tts/voices/ar_JO-kareem-medium.onnx

# ملف واحد بعد تعديل نصه فقط (يتخطى غير المتغير تلقائيًا)
python tools/tts/generate_audio.py --force
```

المخرجات:

```
public/audio/lesson-01-section-01.mp3
public/audio/audio-manifest.json
```

كل عنصر في المانيفست:

```json
{
  "file": "lesson-01-section-01.mp3",
  "lessonId": "lesson-01",
  "sectionId": "lesson-01-section-01",
  "durationSeconds": 42.6,
  "engine": "piper",
  "voice": "ar_JO-kareem-medium",
  "sampleRate": 22050,
  "checksum": "sha256 للنص",
  "scriptChecksum": "sha256 للنص",
  "sourceScript": "content/audio-scripts/lesson-01-section-01.txt",
  "generatedAt": "2026-12-10T18:00:00Z"
}
```

## صيغة ملف النص

```
# lessonId: lesson-01
# sectionId: lesson-01-section-01
# voice: ar_JO-kareem-medium
النص الذي سيُقرأ. سطر واحد أو أكثر.
```

أي سطر يبدأ بـ `#` قبل النص يُعد بيانات وصفية. اسم الملف يحدد اسم MP3.

## متطلبات العتاد

| السيناريو | المعالج | الذاكرة | كرت الشاشة | الزمن التقديري لدقيقة صوت |
| --- | --- | --- | --- | --- |
| Piper على CPU | 4 أنوية حديثة | 8GB | لا يحتاج | 10–40 ثانية |
| Piper على CPU ضعيف | 2 نوى | 4GB | لا يحتاج | 1–2 دقيقة |
| XTTS v2 | 4 أنوية | 16GB | 6–8GB VRAM | 30–90 ثانية |
| XTTS على CPU فقط | 8 أنوية | 16GB | — | 5–15 دقيقة (غير عملي) |
| Chatterbox | 8 أنوية | 16GB | 8GB+ | 1–3 دقائق |

المساحة: ~2GB لكل محرّك + 1–3MB لكل دقيقة MP3.

## نصائح وضوح للعربية

1. جملة واحدة لكل فكرة، 8–15 كلمة. النقطة أهم من الفاصلة.
2. اكتب الأرقام بالكلمات: «ثلاثة» لا «3»، إلا في المعادلات.
3. أضف التشكيل للكلمات الملتبسة فقط: «عَلِم» و«عِلْم».
4. اكتب الرموز: «درجة مئوية» لا «°C»، و«يساوي» لا «=».
5. افصل بين الفقرات بسطر فارغ؛ Piper يقرأ الوقف بشكل أفضل.
6. لا تكتب توجيهات للممثل بين النص؛ ضعها في تعليق `#`.
7. استخدم 22.05kHz أو 24kHz، وMP3 بسرعة 128kbps.
8. طبّع الصوت إلى −16 LUFS تقريبًا قبل النشر (ffmpeg: `loudnorm`).
9. اسمع أول 10 ثوانٍ من كل ملف؛ الأخطاء تظهر في البداية عادة.
10. أعد توليد القسم فقط عند تعديل نصه؛ الأداة تتخطى غير المتغير.

## استكشاف الأخطاء

- **`ffmpeg not found`**: ثبّت ffmpeg وأعد فتح الطرفية. الأداة تحفظ WAV بدل MP3 وتنبهك.
- **`piper model not found`**: مرّر `--voice` بمسار `.onnx` الكامل.
- **صوت غير عربي**: تأكد أن النموذج `ar_*` وليس إنجليزيًا.
- **مانيفست تالف**: احذفه وأعد التشغيل؛ سيُبنى من جديد.
- **نص فارغ**: الملف يُتخطى مع رسالة، ولا يوقف بقية الملفات.
