# public/audio/

ملفات MP3 الناتجة من `tools/tts/generate_audio.py`، مع `audio-manifest.json`.
كل عنصر في المانيفست:

```json
{
  "file": "lesson-01-section-01.mp3",
  "lessonId": "lesson-01",
  "sectionId": "lesson-01-section-01",
  "durationSeconds": 0,
  "engine": "piper",
  "voice": "ar_JO-kareem-medium",
  "sampleRate": 22050,
  "checksum": null,
  "generatedAt": "2026-01-01T00:00:00.000Z"
}
```

المنصة تبني منه `AudioFile` مع `url: "/audio/<file>"`.
