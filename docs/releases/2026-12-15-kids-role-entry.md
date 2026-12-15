# Release Notes — Kids Role Entry & PWA Update Prompt (`2026-12-15`)

- **التاريخ:** 2026-12-15
- **فرع الإصدار النشط (محمي — لا يُحذف ولا يُدفع إليه بـ `--force`):** `feat/student-report-cards`
- **Build ID (`__APP_BUILD_ID__`):** `202612152202`
- **الواجهة (PWA `trxtrxklaud/providence-pw`):** `f504dede4779ca78806f4f142325c253d3556a23` (`f504ded`)
- **الباكند (`trxtrxklaud/providence-archived-2026-10-23`):** `a6daacf261a76f7a25aa9efba22b0022938ca2d5` (`a6daacf2`)
- **Pull Requests المدموجة:**
  - PWA PR [#1](https://github.com/trxtrxklaud/providence-pw/pull/1): `feat(kids): role-aware child space entry (#1)`
  - PWA PR [#2](https://github.com/trxtrxklaud/providence-pw/pull/2): `feat(pwa): visible update prompt for parents (#2)`
  - Backend PR [#29](https://github.com/trxtrxklaud/providence-archived-2026-10-23/pull/29): `feat(kids): enforce role-scoped student access (#29)`

---

## المسارات الجديدة والمحميّة
- `/admin/kids/:childId/*` (`materials`, `museum`, `draw`, `math`) — للأدوار `admin`, `super-admin`.
- `/teacher/kids/:childId/*` (`materials`, `museum`, `draw`, `math`) — للأدوار `teacher`, `teacher_female` (تلاميذ الأقسام المسندة فقط).
- `/parent/kids/:childId/*` — دون تغيير (أبناء الولي فقط).
- شريط التحديث المرئي `PwaUpdatePrompt` (`skipWaiting: false`، حارس `sessionStorage: pwa_update_reloaded`) + زر «التحقق من التحديثات» في `/parent/settings`.

---

## نتائج الاختبارات والتحقق
- **الواجهة:**
  - `npm run build`: `BUILD_EXIT=0` (`111` عنصر precache)
  - اختبار شريط التحديث وزر الإعدادات: `PWA_UPDATE_EXIT=0` (`0` أخطاء Console)
  - اختبار انحدار Kids 6/6: `KIDS_REG_EXIT=0` (`0` أخطاء Console)
- **الباكند:**
  - `MobileScopeServiceParityTest`: `OK (2 tests, 17 assertions)` — `BACKEND_EXIT=0`
- **Smoke Test على الإنتاج (`https://app.laprovidencemfondationmnrh.cloud`):**
  - `admin`: **PASS**
  - `teacher` (مربوط + غير مربوط): **PASS**
  - `parent` (`user_id=3`, طفل `632`): **PASS**
  - `PWA` (`sw.js` 200 `no-cache`, `Build: 202612152202`, زر التحديث): **PASS**
  - `0` أخطاء Console، `0` أخطاء 404/500، `0` migrations، `0` ربط تلقائي.

---

## النسخ الاحتياطية (Backups — تُحفظ 7 أيام على الأقل)
- الواجهة: `/var/backups/providence-pwa/dist-20261215-220421.tar.gz` (`6.2M`)
- الباكند: `/var/backups/providence-pwa/backend-20261215-220421.tar.gz` (`2.5K`)

---

## أوامر التراجع (Rollback)

### الواجهة (PWA)
```bash
cd /var/www/providence-pwa
mv dist dist-failed-$(date +%Y%m%d-%H%M%S)
tar -xzf /var/backups/providence-pwa/dist-20261215-220421.tar.gz -C /var/www/providence-pwa
chown -R www-data:www-data /var/www/providence-pwa/dist
systemctl reload nginx
```

### الباكند
```bash
tar -xzf /var/backups/providence-pwa/backend-20261215-220421.tar.gz -C /var/www/providence
chown www-data:www-data /var/www/providence/app/Services/Mobile/MobileScopeService.php
cd /var/www/providence
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
systemctl reload php8.2-fpm
```

---

## ملاحظة أول تحديث للأولياء
النسخة القديمة المثبّتة قبل `202612152202` لا تحتوي على زر «التحقق من التحديثات». للانتقال إليها يكفي أن يقوم الولي بـ **إغلاق التطبيق بالكامل ثم فتحه مرة واحدة**، ومن التحديث التالي سيظهر شريط «يتوفر تحديث جديد للتطبيق» تلقائياً داخل التطبيق.
