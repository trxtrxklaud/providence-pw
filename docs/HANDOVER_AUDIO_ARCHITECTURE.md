# HANDOVER — هندسة الصوت في Providence PWA

> وثيقة تسليم شاملة للبنية الصوتية (النشيد الوطني + نظام صوت الاختبار) كما نُشرت
> إنتاجياً في **Build ID `202612162255`** بتاريخ 2026-12-16/17.
> كل الوقائع هنا مُتحقَّق منها مباشرةً من الشفرة والأصول والمسارات الفعلية على الخادم.
> لا تحتوي الوثيقة أي أوامر `ffmpeg` مُختلَقة؛ انظر القسم 3 للموقف الدقيق.

---

## 1) المسارات الدقيقة لكافة الملفات

### أ) الملفات المصدرية (محليًا — checkout)

الـ root المحلي: `C:\laragon\www\providence-pwa-live`

| الملف | الدور |
|---|---|
| `src/features/holiday-book/pages/AnthemPage.tsx` | صفحة النشيد: زر «استمع» (قفل play/pause)، إعادة التشغيل، بلا autoplay، إيقاف عند unmount، حارس 403. عنصر `<audio>` واحد عبر `audioRef`. |
| `src/features/holiday-book/utils/quizAudio.ts` | نظام صوت الاختبار (Max Active Voices = 1، تكتكة محايدة، مزامنة 10s/5s). `createQuizAudioController()`. |
| `src/features/holiday-book/data/anthem.ts` | نصوص النشيد الرسمية 100% مشكَّلة (`TUNISIA_ANTHEM_*`, `ANTHEM_MAIN_SECTIONS`, `ANTHEM_FULL_SECTIONS`). |
| `src/features/holiday-book/hooks/useEarlyYearsGuard.ts` | حارس «التحضيري + السنة الأولى فقط» وإلا 403. |
| `src/features/holiday-book/hooks/useFirstYearGuard.ts` | حارس «السنة الأولى فقط» (يتحقق من `level_id === FIRST_YEAR_LEVEL_ID` عبر `/mobile/first-year/students/{id}/materials`). |
| `src/modules/kids/art/useVerifiedKidsChild.ts` | جذر المصادقة: `useVerifiedKidsChild(childId)` (أوضاع parent/admin/teacher، مقنّع بـ `KIDS_ENABLED`). |

### ب) أصول الصوت (مصدر → إنتاج)

- `public/audio/anthem/anthem.mp3` — ملف النشيد الرسمي.
  - الحجم بعد النشر (production): **943 483 B**.
  - الحجم قبل النشر (النسخة الاحتياطية): **983 190 B**.
- `public/audio/quiz/*` — 81 ملفًا:
  - `q1`–`q12` × (`_question`,`_answer`,`_opt1`,`_opt2`,`_opt3`) = 60.
  - مؤثرات: `start_cue.mp3`,`bell_reveal.mp3`,`countdown_321.mp3`,`math_instruction.mp3`,`math_result_reveal.mp3` = 5.
  - مديح: 12 ملف `praise_*` (`amazing`,`bravo`,`creative`,`culture`,`english_king`,`excellent`,`hero`,`mashallah`,`special_student`,`superheroes`,`try_again`,`very_good`).
  - توقيت: `timer_tick_pure.mp3`,`voice_remaining_10s.mp3`,`voice_remaining_5s.mp3` + `timer_tick_10s.mp3` **غير مستخدم** في الكود (يتيم/لجزء تراثي).
- `public/audio/animals/*` — 25 ملفًا (11 حيوانًا × `_name` و`_sound` + `intro.mp3`,`outro.mp3`,`prompt_mimic.mp3`). تُستهلك في `AnimalSoundsPage.tsx`.

**إجمالي ملفات الصوت: 107 ملف `mp3`.**

### ج) المسارات الإنتاجية على الخادم (production)

- مجلد النشر: `/var/www/providence-pwa/dist`
  - الملكية: `www-data:www-data`، المجلدات `755`، الملفات `664`.
  - النشيد الحي: `/var/www/providence-pwa/dist/audio/anthem/anthem.mp3` = 943 483 B.
  - حزمة النشيد: `/var/www/providence-pwa/dist/assets/AnthemPage-CvRBaQ2P.js` (12 641 B، معرّفات React مُختزَلة).
  - الملف الحي: `index-Btehsg99.js` يحمل Build ID `202612162255`.
- مجلد الـ Rollback (سابق النشر): `/var/www/providence-pwa/dist-prev-20261216-225739` (النسخة القديمة، النشيد 983 190 B).
- النسخة الاحتياطية المؤرَّخة الكاملة: `/var/backups/providence-pwa/dist-anthem-listen-diacritics-20261216-225739.tar.gz` (9 648 751 B، 278 عنصرًا، النشيد القديم 983 190 B، مُتحقَّق من سلامتها).

> **ملاحظة التسمية:** نص المهمة استخدم لفظ `province` (مثل `/var/www/province-pwa/...`)،
> لكن المجلد الفعلي على الخادم هو **`providence`**. كل أوامر النشر/الاحتياط/الرجوع أعلاه
> تمّت على المسار الصحيح `providence`.

### د) خادم web / API

- nginx vhost: `/etc/nginx/sites-available/province-pwa`
  - `server_name app.laprovidencemfondationmnrh.cloud`
  - `root /var/www/providence-pwa/dist`
  - SPA fallback: `try_files $uri $uri/ /index.html;`
  - الـ API يُترجَم إلى PHP-FPM (Laravel) عند `/var/www/province/public/index.php`.
  - ssl على 443 + http على 80.
- النطاق الحي: `https://app.laprovidencemfondationmnrh.cloud`

---

## 2) قفل زر «استمع» (نصف النشيد — AnthemPage.tsx)

- عنصر صوت واحد: `<audio ref={audioRef} preload="metadata" data-testid="anthem-audio-element">` — **بلا autoplay** (`preload="metadata"` فقط، لا `autoplay`/`muted`).
- زر الاستماع: `data-testid="anthem-audio-toggle"`، التسمية تتقلب بين
  `اِسْتَمِعْ إِلَى النَّشِيدِ الْوَطَنِيِّ` ↔ `إِيقَافٌ مُؤَقَّتٌ` (قفل play/pause).
- `handleRestart()`: `data-testid="anthem-audio-restart"` يعيد التشغيل من البداية.
- عند unmount: التأثير ينهي الصوت (`pause()` + `currentTime = 0`) — لا صوت ينجُح من الصفحة.
- 403: عبر `useVerifiedKidsChild(childId)` → `data-testid="anthem-forbidden-403"`.
- الشرائح `ANTHEM_MAIN_SECTIONS` (`data-testid="anthem-sadr"`/`"anthem-ajuz"`) والنص الكامل
  القابل للتوسّع `ANTHEM_FULL_SECTIONS` (`data-testid="anthem-full-toggle"`).
- `ANTHEM_AUDIO_SRC = '/audio/anthem/anthem.mp3'`.

> ملاحظة التحقق: المعرّفات الإنجليزية (مثل `isPlaying`, `togglePlay`) **تُمحى** في الحزمة
> المُنتَجة `AnthemPage-CvRBaQ2P.js` (React minify)؛ لذلك grep المعرّفات الإنجليزية يعيد 0.
> التحقق الإيجابي الوحيد للقفل هو تفاعل متصفحي حي، أو قراءة المصدر غير المختصَر.

---

## 3) أدوات وهندسة الصوت (Max Active Voices = 1)

### الموقف الدقيق بخصوص أوامر ffmpeg / sox

**لا توجد أي أوامر `ffmpeg` أو `sox` أو سكريبتات معالجة صوت مُلتَزِمة (committed) في المستودع.**
تمّ التحقق من ذلك بعرض كامل للمستودع:
- `grep -rniE "ffmpeg|libmp3lame|sox|soxconverter" -l .` → **لا نتائج حقيقية** (خارج `krs-l-Tl.html`).
- الظهورات في `src/features/holiday-book/source/krs-l-Tl.html` (الأسطر 290/301/325/340) كانت
  **إيجابيات خاطئة** على بيانات `base64` (توقيعات PNG/JPEG مضمَّنة) وليست نص أوامر.

لذلك لا تُدوَّن هنا أي أوامر ffmpeg «بدقة» لأنها غير موجودة في المستودع. ما يُدوَّن هو
**حقائق الهندسة المؤكَّدة** من الكود والأصول.

### مبدأ Max Active Voices = 1

في `quizAudio.ts`: `createQuizAudioController()` يحافظ على:
- `activeEl: HTMLAudioElement | null` — عنصر واحد نشط فقط.
- `sequenceId` (تزايد أحادي) + `answeringSeqId` + `readingLockSeqId` — قفل يمنع تسرّب
  تسلسلات قديمة: `stopAll()` يزيد `sequenceId` فتصبح كل المعالجات الجارية بلا مفعول.

### حدود التقطيع (التقطيع المحتوى، لا التقطيع بأداة)

لا يوجد تقطيع صوتي بأداة (لا ffmpeg/sox). التنظيم الموجود هو تقطيع **محتوى** على مستوى الملفات:
- كل سؤال `qN` مقسَّم مسبقًا إلى `_question` + `_answer` + `_opt1/2/3` (60 ملفًا لـ 12 سؤالًا).
- المؤثرات والمديح والتوقيت ملفات مستقلة صغيرة.

### مستويات الصوت (مؤكَّدة من الكود)

- التكتكة المحايدة `timer_tick_pure.mp3`: `loop = true`، `volume = 0.85`، `preload='auto'`.
- التنبيهات الصوتية (`voice_remaining_10s/5s.mp3`) وقطع القراءة/المديح: `volume = 1.0`، `loop = false`.
- `QUIZ_AUDIO_BASE = '/audio/quiz'`.

---

## 4) قواعد التوقيت (نظام الاختبار)

كل ما يلي يعيش في **نظام صوت الاختبار** `quizAudio.ts` (لا في `AnthemPage.tsx`):

- **`UNIVERSAL_TIMER_SECONDS = 25`** (ثابت مُصدَّر). المؤقّت يبدأ عند 25 بعد قراءة السؤال.
- **التكتكة المحايدة**: `timer_tick_pure.mp3` (خالٍ تمامًا من أي كلام بشري)، تعمل أثناء الإجابة
  بمستوى 0.85 مع حلقة، متوقّفة (بلا صوت) أثناء مرحلة قراءة السؤال والخيارات.
- **مزامنة تنبيه 10s و 5s**: تُطلق **حصريًا** عندما يهبط عداد الشاشة إلى 10 ثم 5:
  - عند 10 → `voice_remaining_10s.mp3` ثم استئناف التكتكة المحايدة.
  - عند 5 → `voice_remaining_5s.mp3` ثم استئناف التكتكة.
  - إطلاق التنبيه من `notifyTimerSecond(remainingSeconds)`؛ استئناف التكتكة بعد `onended`/`onerror`
    فقط إذا لم يتغيّر `sequenceId` (إلا بقي).
- **`startAudioFirstQuestion`**: محروس بـ `isReadingLocked()`.
  - المرحلة 1: قراءة السؤال + الخيارات كاملة (المؤقّت مجمّد عند 25، التكتكة صامتة، `readingLockSeqId` مضبوط).
  - المرحلة 2: `readingLockSeqId=null` → `onQuestionEnded` → تشغيل `start_cue.mp3` → `answeringSeqId=mySeq` → `onTimerStart()` (يبدأ 25s) → `startPureTickOnCurrentSeq`.
- **`playAnswerEvaluation`**: `stopAll()` فوري؛ سلسلة = صوت الخيار المضغوط → `bell_reveal.mp3` →
  (صحيح: `praiseUrl ?? pickRandomPraise()` | خطأ: `praise_try_again.mp3`).
- **`pickRandomPraise()`**: عشوائي من `MATH_RANDOM_PRAISE_POOL` (9 عناصر) مع تجنّب التكرار الفوري.

> ملاحظة «قفل زر استمع» في التوقيت: قفل play/pause الفعلي لزر الاستماع خاص بالنشيد
> (القسم 2)، بينما «قفل القراءة» (`readingLockSeqId`) خاص بنظام الاختبار (القسم 4).

---

## 5) قواعد الأمان وحراس الأدوار

- **الوصول المسموح:** «التحضيري + السنة الأولى فقط». أي مستوى أعلى (السنة الثانية فما فوق)
  يستلم **403** برسالة «هذا المحتوى مخصّص لأقسام التحضيري والسنة الأولى فقط.»
- **جذر المصادقة:** `useVerifiedKidsChild(childId)` في `src/modules/kids/art/useVerifiedKidsChild.ts`.
  - أوضاع: `parent` / `admin` / `teacher` (مشتقّة من المسار عبر `inferKidsModeFromPath`).
  - مقنّعة بـ `KIDS_ENABLED`؛ تتطلب `actorId` + `childIdNum` صحيحًا موجبًا.
  - التحقق: الوالد عبر `parentAPI.getChildren()`، المدير عبر `/mobile/admin/students/{id}`،
    المعلّم عبر `teacherAPI.getSections()` ثم `getSectionStudents`. أي فشل → `authorized=false`.
- **`useEarlyYearsGuard`**: يتحقق من `isEarlyYearsLevel`؛ غير مسموح → 403.
- **`useFirstYearGuard`**: مسار مزدوج: `useVerifiedKidsChild` +
  `GET /mobile/first-year/students/{id}/materials`؛ مسموح فقط إذا
  `authorized && Number(level_id)===FIRST_YEAR_LEVEL_ID && Array.isArray(modules)`؛ وإلا 403
  «هذا المحتوى مخصص لتلاميذ السنة الأولى فقط.»
- **`AnthemPage.tsx`** تستخدم `useVerifiedKidsChild` لعرض حالة 403 (`anthem-forbidden-403`).

---

## 6) البناء، الاختبار، النشر الذري، والرجوع

### أوامر البناء (أفعال — من `package.json`)

- `npm run build` = `tsc -b && vite build` (البناء الكامل + PWA).
- `npm run typecheck` = `tsc --noEmit`.
- `npm run lint` = oxlint.
- `npm run preview` — معاينة محلية.

> لا يوجد أي script اختبارات في `package.json` ولا اعتماد Playwright (TS).

### الاختبار (Playwright — Python فقط)

- الاختبار الوحيد: `tests/section_switch_regression.test.py` (Python،
  `playwright.sync_api`). **اختبار تبديل أقسام لوحة المعلّم — لا علاقة له بالصوت.**
- التشغيل: `python tests/section_switch_regression.test.py`.
  - يتطلب بناءً مسبقًا (يدّعي `dist/`) → شغّل `npm run build` أولًا.
  - يخدم `dist/` عبر `http.server` محلي، يُقلّد `/api/mobile/teacher/sections/*`، ويُوثّق
    المعلّم #64 عبر `localStorage` (`providence_auth_token`/`providence_auth_user`/`providence_active_role`).
- **لا يوجد إطار Playwright/TS للصوت**؛ التحقق الصوتي في نشر هذه الدورة كان يدويًا عبر `curl`
  (تحقق حي: ترويسة `/audio/anthem/anthem.mp3` = 200 `audio/mpeg`، Build ID ظاهر، التشكّل
  الكامل حي، بلا أخطاء Console أو 500).

### النشر الذري (Atomic Swap) — على production

1. نسخة احتياطية مؤرَّخة قبل النشر:
   `/var/backups/providence-pwa/dist-anthem-listen-diacritics-20261216-225739.tar.gz`.
2. رفع الحزمة الجديدة إلى `dist-staging-<ts>` ثم `mv` إلى الموضع.
3. تبديل ذري بعمليتي `rename(2)` (نقل المجلد القديم إلى `dist-prev-<ts>` ثم الجديد إلى `dist`).
4. ترميم الملكية/الصلاحيات بعد التبديل:
   `chown -R www-data:www-data /var/www/providence-pwa/dist` (مجلدات 755، ملفات 664).

### أمر الـ Rollback

```bash
# العودة إلى النسخة السابقة
rm -rf /var/www/providence-pwa/dist
mv /var/www/providence-pwa/dist-prev-20261216-225739 /var/www/providence-pwa/dist
chown -R www-data:www-data /var/www/providence-pwa/dist
# (مجلدات 755، ملفات 664)
```

بديل: استعادة كاملة من النسخة الاحتياطية:
```bash
rm -rf /var/www/providence-pwa/dist
mkdir -p /var/www/providence-pwa/dist
tar -xzf /var/backups/providence-pwa/dist-anthem-listen-diacritics-20261216-225739.tar.gz -C /var/www/providence-pwa/dist
chown -R www-data:www-data /var/www/providence-pwa/dist
```

> **تحذير:** لا تدفع إطلاقًا إلى الـ remote المحلي `vps` (الذي يشير إلى الخادم الحي)؛
> خاصية push عليه مُعيَّنة على `DISABLED-live-server-do-not-push`.

---

## ملخص سريع

| العنصر | القيمة |
|---|---|
| Build ID | `202612162255` |
| النشيد (production) | 943 483 B |
| النشيد (قبل النشر / الاحتياط) | 983 190 B |
| إجمالي ملفات الصوت | 107 mp3 |
| Max Active Voices | 1 (`activeEl` + `sequenceId`) |
| مؤقّت الاختبار | 25s |
| التكتكة | `timer_tick_pure.mp3` @ 0.85, loop |
| التنبيهات | 10s/5s @ 1.0, غير متكررة |
| الحارس | التحضيري + 1st year فقط، 403 لـ 2nd+ |
| ffmpeg/sox في المستودع | غير موجود (لا أوامر ملتزَمة) |
