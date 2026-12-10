# Supabase

## الترحيلات

نفّذ الملفات بالترتيب في SQL Editor أو عبر Supabase CLI:

```bash
supabase db push
# أو
psql "$DATABASE_URL" -f supabase/migrations/0001_extensions_and_types.sql
```

| الملف | المحتوى |
| --- | --- |
| 0001 | الامتدادات وأنواع enum |
| 0002 | profiles وclasses ودوال الأدوار ومشغّل إنشاء الملف الشخصي |
| 0003 | units, lessons, sections, audio_files, whiteboard_timelines |
| 0004 | questions, exams, exam_questions, attempts, answers, progress |
| 0005 | badges, user_badges, daily_challenges |
| 0006 | experiments وأدواتها وخطواتها ومحاولاتها |
| 0007 | تفعيل RLS وسياسات كل دور |

## الأدوار

- **student**: يقرأ المحتوى المنشور فقط، ويكتب محاولاته وتقدمه.
- **teacher**: يقرأ كل المحتوى، يدير فصوله، ويقرأ أعمال طلابه.
- **admin**: كل شيء.

الدور لا يُقرأ من بيانات التسجيل: مشغّل `handle_new_user` ينشئ كل حساب كطالب،
و`prevent_role_escalation` يمنع أي مستخدم من رفع دوره بنفسه.

## ملاحظات

- الشارات تُمنح من الخادم بمفتاح service role بعد تصحيح المحاولة.
- كل صف محتوى يحمل `source_page` و`source_verification`، ولا يُنشر قبل `verified`.
- `scripts/seed.mjs` هيكل فقط: لا يكتب محتوى.
