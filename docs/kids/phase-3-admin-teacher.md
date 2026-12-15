# Kids Phase 3 — إدارة محتوى الأطفال (الإدارة والمعلم والولي)

تاريخ التوثيق: 2026-12-15

## 1. مسارات API الخلفية (20 مساراً في `routes/mobile.php`)

### الإدارة (`/api/mobile/admin/kids` — `mobile_role:admin` + `mobile_admin:manage_announcements`)
| # | Method | Route | Action |
|---|---|---|---|
| 1 | `GET` | `/api/mobile/admin/kids/contents` | `KidsAdminController@index` |
| 2 | `POST` | `/api/mobile/admin/kids/contents` | `KidsAdminController@store` |
| 3 | `GET` | `/api/mobile/admin/kids/contents/{content}` | `KidsAdminController@show` |
| 4 | `PUT` | `/api/mobile/admin/kids/contents/{content}` | `KidsAdminController@update` |
| 5 | `DELETE` | `/api/mobile/admin/kids/contents/{content}` | `KidsAdminController@destroy` |
| 6 | `POST` | `/api/mobile/admin/kids/contents/{content}/assign-sections` | `KidsAdminController@assignSections` |
| 7 | `GET` | `/api/mobile/admin/kids/sections` | `KidsAdminController@sections` |
| 8 | `GET` | `/api/mobile/admin/kids/submissions` | `KidsAdminController@submissions` |

### المعلّم (`/api/mobile/teacher/kids` — `mobile_role:teacher` + `permission:view_own_sections`)
| # | Method | Route | Action |
|---|---|---|---|
| 9 | `GET` | `/api/mobile/teacher/kids/contents` | `KidsTeacherController@index` |
| 10 | `GET` | `/api/mobile/teacher/kids/contents/{content}` | `KidsTeacherController@show` |
| 11 | `POST` | `/api/mobile/teacher/kids/contents` | `KidsTeacherController@store` |
| 12 | `PUT` | `/api/mobile/teacher/kids/contents/{content}` | `KidsTeacherController@update` |
| 13 | `DELETE` | `/api/mobile/teacher/kids/contents/{content}` | `KidsTeacherController@destroy` |
| 14 | `POST` | `/api/mobile/teacher/kids/contents/{content}/assign-sections` | `KidsTeacherController@assignSections` |
| 15 | `GET` | `/api/mobile/teacher/kids/sections/{section}/submissions` | `KidsTeacherController@submissions` |
| 16 | `POST` | `/api/mobile/teacher/kids/submissions/{submission}/grade` | `KidsTeacherController@grade` |

### الوليّ (`/api/mobile/parent/kids` — `mobile_role:parent` + `permission:view_own_children` + `throttle:api-parent`)
| # | Method | Route | Action |
|---|---|---|---|
| 17 | `GET` | `/api/mobile/parent/kids/contents` | `KidsParentController@index` |
| 18 | `GET` | `/api/mobile/parent/kids/contents/{content}` | `KidsParentController@show` |
| 19 | `POST` | `/api/mobile/parent/kids/contents/{content}/submit` | `KidsParentController@submit` |
| 20 | `GET` | `/api/mobile/parent/kids/submissions` | `KidsParentController@submissions` |

### مسارات الواجهة الجديدة (`src/App.tsx`)
- `/kids/admin/contents` → `KidsAdminContentsPage` (lazy, `ProtectedRoute` لـ `admin`, `super-admin`)
- `/kids/teacher/contents` → `KidsTeacherContentsPage` (lazy, `ProtectedRoute` لـ `teacher`, `teacher_female`)

---

## 2. صلاحيات الأدوار والعزل

- **الإدارة (`admin`)**: CRUD كامل على جميع محتويات `game` و`story` (يرفض `exercise` برمز `422`)، وتعيين لأي قسم في المدرسة، واستعراض جميع التسليمات.
- **المعلّم (`teacher`)**:
  - `GET ?mine=1` يعرض ما أنشأه فقط شاملاً المسودات (`is_active=false`) مع `can_edit=true`.
  - التعديل والحذف والتعيين محصورة بما أنشأه المعلم فقط (`403` على محتوى معلم آخر).
  - التعيين للأقسام محصور بأقسام المعلم في السنة النشطة عبر `MobileScopeService` (`403` على قسم أجنبي).
  - تعديل موثق في `KidsTeacherController.php`: إضافة `is_active` و`created_at` في `index()` لدعم عرض حالة `draft/published` في الواجهة، والسماح لصاحب المحتوى المنشور بمعاينته عبر `show()` قبل تعيين أقسامه.
- **الوليّ (`parent`)**:
  - يرى المحتوى المنشور (`is_active=true`) والمُرسل لقسم ابنه في السنة النشطة فقط.
  - لا يرى المسودات (`403`) ولا محتوى قسم آخر (`403`).
  - عند الإرسال (`submit`)، لا يمكن تعديل أو إعادة إرسال تسليم تم تصحيحه (`status=graded` → `422`).

---

## 3. نتيجة الاختبارات (`php artisan test --filter=Kids`)

- **9 اختبارات ناجحة (40 تأكيداً) في 1.45s** على SQLite `:memory:`:
  - `teacher can create update and delete own content`
  - `teacher cannot update or delete other teachers content 403`
  - `teacher assign own section and blocked on foreign section 403`
  - `admin can update and delete all contents`
  - `parent sees own section only and cannot see draft`
  - `teacher mine 1 includes own draft and excludes others`
  - `exercise type is rejected with 422 for admin and teacher`
  - `graded submission cannot be overwritten`
  - `seeders are idempotent and import 18 games and 6 stories`

---

## 4. نتيجة البناء (`npm run build`)

- `tsc -b && vite build`: **0 أخطاء TypeScript**، البناء اكتمل خلال `4.26s`.
- الحزم الناتجة لوحدة Kids:
  - `dist/assets/kidsApi-DC03HPqL.js` (`9.85 kB`)
  - `dist/assets/KidsContentForm-B6tjQxjE.js` (`11.80 kB`)
  - `dist/assets/KidsAdminContentsPage-DCa0dtuQ.js` (`17.97 kB`)
  - `dist/assets/KidsTeacherContentsPage-DJIK06GI.js` (`13.27 kB`)
  - `dist/assets/KidsQuiz-Ca2QL4nS.js` (`7.05 kB`)
  - `dist/assets/KidsGamesPage-aR9z4DUj.js` (`1.31 kB`)
  - `dist/assets/KidsStoriesPage-Dx4cGi9G.js` (`1.31 kB`)
  - `PWA precache`: `103 entries (2168.98 KiB)`.

---

## 5. سيناريو التسليم الفعلي بالأوقات

### أ) اللعبة (`E2E_DELIVERY_لعبة`)
| الخطوة | Method + URL | Status | الوقت | JSON مختصر |
|---|---|---|---|---|
| 1. إنشاء بمعلم A | `POST /api/mobile/teacher/kids/contents` | `201` | `2026-12-15T00:02:18+01:00` | `{"id":3,"type":"game","title":"E2E_DELIVERY_لعبة"}` |
| 2–3. إرسال لقسم A | `POST /api/mobile/teacher/kids/contents/3/assign-sections` | `200` | `2026-12-15T00:02:18+01:00` | `{"id":3,"sections":[1]}` |
| 4. ولي A يراها | `GET /api/mobile/parent/kids/contents?student_id=1` | `200` | `2026-12-15T00:02:18+01:00` | `{"total_visible":3,"delivered_found":true,"title":"E2E_DELIVERY_لعبة"}` |
| 5. ولي B لا يراها | `GET /api/mobile/parent/kids/contents?student_id=2` & `GET .../3?student_id=2` | `200` / `403` | `2026-12-15T00:02:18+01:00` | `{"total_visible":0,"delivered_found":false}` / `{"message":"عذراً، لا تملك صلاحية للوصول"}` |
| 6. تعديل بمعلم A | `PUT /api/mobile/teacher/kids/contents/3` | `200` | `2026-12-15T00:02:18+01:00` | `{"id":3,"title":"E2E_DELIVERY_لعبة (معدّل)"}` |
| 7. حذف بمعلم A | `DELETE /api/mobile/teacher/kids/contents/3` | `200` | `2026-12-15T00:02:18+01:00` | `{"message":"تم حذف المحتوى بنجاح"}` |

### ب) القصة (`E2E_DELIVERY_قصة`)
| الخطوة | Method + URL | Status | الوقت | JSON مختصر |
|---|---|---|---|---|
| 1. إنشاء بمعلم A | `POST /api/mobile/teacher/kids/contents` | `201` | `2026-12-15T00:02:18+01:00` | `{"id":4,"type":"story","title":"E2E_DELIVERY_قصة"}` |
| 2–3. إرسال لقسم A | `POST /api/mobile/teacher/kids/contents/4/assign-sections` | `200` | `2026-12-15T00:02:18+01:00` | `{"id":4,"sections":[1]}` |
| 4. ولي A يراها | `GET /api/mobile/parent/kids/contents?student_id=1` | `200` | `2026-12-15T00:02:18+01:00` | `{"total_visible":3,"delivered_found":true,"title":"E2E_DELIVERY_قصة"}` |
| 5. ولي B لا يراها | `GET /api/mobile/parent/kids/contents?student_id=2` & `GET .../4?student_id=2` | `200` / `403` | `2026-12-15T00:02:18+01:00` | `{"total_visible":0,"delivered_found":false}` / `{"message":"عذراً، لا تملك صلاحية للوصول"}` |
| 6. تعديل بمعلم A | `PUT /api/mobile/teacher/kids/contents/4` | `200` | `2026-12-15T00:02:18+01:00` | `{"id":4,"title":"E2E_DELIVERY_قصة (معدّل)"}` |
| 7. حذف بمعلم A | `DELETE /api/mobile/teacher/kids/contents/4` | `200` | `2026-12-15T00:02:18+01:00` | `{"message":"تم حذف المحتوى بنجاح"}` |

---

## 6. التحقق من وضع عدم الاتصال (Offline)

- لم يُعدَّل `offlineSyncQueue.ts`. يعتمد `GET /mobile/parent/kids/contents` على `requestCache.ts` (`persistOffline: true` لقاعدة `/mobile/parent/`).
- عند استرجاع لقطة مخزنة برأس `x-offline-snapshot=1`، تعرض `KidsGamesPage` و`KidsStoriesPage` شارة **«بيانات محفوظة»**.
- نتائج الاختبار بـ 4 خطوات:
  1. **online**: `status: 200`, `count: 1`, تخزين في IndexedDB.
  2. **offline**: `online: false`, `snapshot_served: true`, `x-offline-snapshot=1`, عرض شارة `بيانات محفوظة`.
  3. **reload**: `survived_reload: true`, بقاء النسخة المخزنة بعد إعادة التحميل دون اتصال عبر Service Worker.
  4. **عودة الاتصال**: `online: true`, `status: 200`, `badge_cleared: true`.

---

## 7. ما لم يُنفّذ (حسب القيود)

- لم يتم تنفيذ `git push` ولا `merge main` ولا أي نشر على الإنتاج.
- حارس `KIDS_ENABLED = false` باقٍ كما هو حتى المراجعة والقرار بالتفعيل.
- لم تُحذف ملفات `src/modules/kids/content/level1..6.ts` (تبقى كبيانات أولية).
- لم يُضف نوع `exercise` (مرفوض في الواجهة وفي الخادم برمز `422`).
- لم يُمس `offlineSyncQueue.ts` أو أي جداول/بيانات حقيقية.

---

## 8. خطوات النشر والرجوع (عند اعتماد المراجعة)

### النشر
1. الخادم: تشغيل `php artisan migrate --force` (للجداول الثلاثة `kids_contents`, `kids_content_section`, `kids_submissions`) ثم `php artisan db:seed --class=KidsContentSeeder --force` (لا يكرر ولا يعيّن أقساماً).
2. الواجهة: ضبط `KIDS_ENABLED = true` عند الرغبة بالتفعيل، ثم `npm run build` وأخذ نسخة احتياطية من `/var/www/providence-pwa/dist` قبل استخراج الحزمة الجديدة.

### الرجوع (Rollback)
1. الواجهة: إعادة مجلد النسخة الاحتياطية لـ `dist` أو إعادة `KIDS_ENABLED = false`.
2. الخادم: `php artisan migrate:rollback --step=3` (عند الحاجة فقط وبموافقة صريحة؛ الجداول معزولة تماماً عن بقية النظام).

## تحديث تعليمات النشر (تخزين الإعدادات والمسارات كاشياً)
بعد أي نشر للخادم (Backend)، يجب تنفيذ:
```bash
php artisan config:cache
php artisan route:cache
```
والتحقق أن `.env` لا يُقرأ أثناء الطلبات (`app()->configurationIsCached() === true` و`env('DB_DATABASE') === null`).
