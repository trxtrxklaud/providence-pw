# تطبيق Providence ERP — تطبيق الويب التقدمي (PWA)

تطبيق ويب تقدمي (Progressive Web Application) مستقل تماماً وعالي الجودة مخصص لمجمع لا بروفيدانس (Complexe La Providence) بسيدي بوزيد، تونس. مصمم للهواتف الذكية والأجهزة اللوحية بتجربة مستخدم فاخرة وسلسة باللغة العربية (RTL-first).

---

## 🌟 الميزات والمواصفات الأساسية

1. **تطبيق منفصل بالكامل (Decoupled Frontend-only):**
   - يعمل كتطبيق مستقل مبني بتقنيات الويب الحديثة، دون أي تعديل أو مساس بباك إند منصة Laravel الأساسية أو قواعد بياناتها.
   - يستهلك الـ API الحالي للمنصة (`https://laprovidencemfondationmnrh.cloud/api`).

2. **تطبيق ويب تقدمي متكامل (Full PWA):**
   - قابل للتثبيت على الهواتف (iOS و Android) وشاشات سطح المكتب.
   - يدعم وضع عدم الاتصال (Offline Mode) مع تخزين مؤقت للواجهات والطلبات الأساسية عبر Service Worker (Workbox).
   - واجهة تنبيه ذكية عند انقطاع الاتصال (`OfflineBanner`).
   - تنبيه مخصص لتثبيت التطبيق على الشاشة الرئيسية (`InstallPrompt`).

3. **هوية بصرية فاخرة وأصيلة للمؤسسة التربوية:**
   - خط **Cairo** العربي المتناسق والمقروء.
   - نظام لوني يعكس الفخامة والحيوية: برتقالي مجمع لا بروفيدانس (`#F97316`)، بنفسجي ملكي فاخر (`#7C3AED`)، وكحلي داكن (`#0F172A`).
   - أيقونات دقيقة واحترافية من مكتبة `lucide-react` متوافقة تماماً مع الاتجاه من اليمين إلى اليسار (RTL).
   - تجربة لمسية مخصصة للأجهزة الذكية (Safe Area Insets للـ iOS، ردود فعل حركية للأزرار، تحميل هيكلي Skeleton Loader).

4. **دعم الأدوار المتعددة في تطبيق واحد موحد (Multi-Role Unified PWA):**
   - **أولياء الأمور (Parents):**
     - متابعة ملفات الأبناء المسجلين.
     - كشف الحساب المالي التفاعلي (Ledger) للرسوم والأقساط.
     - سجل الوصولات وإيصالات الدفع الصادرة.
     - متابعة الحضور والغياب والتبريرات.
     - الإعلانات والتعميمات المدرسية الموجهة للأولياء.
   - **المعلّمون (Teachers):**
     - استعراض الأقسام والفصول المسندة.
     - قوائم التلاميذ وبيانات الاتصال بالأولياء في حالات الطوارئ.
     - تسجيل الحضور والغياب اليومي بنقرة زر وإرساله مباشرة للنظام.
     - رصد وتدوين الأعداد والملاحظات التقييمية.
   - **الإدارة والموظفون (Staff / Administrative):**
     - لوحة مؤشرات الأداء الحية (التسجيلات، نسب الحضور، الأقسام).
     - محرك بحث سريع وفوري في قاعدة بيانات التلاميذ.
     - دليل المدرسين والموظفين والوظائف.
   - **المدير العام (Admin):**
     - الإشراف الشامل والمؤشرات المركزية.
     - استعراض المستخدمين، الصلاحيات الفعالة وحالة الحسابات.

---

## 🛠️ الحزمة التقنية (Tech Stack)

- **بيئة العمل:** React 19 + TypeScript + Vite 8
- **التنسيق والتصميم:** Tailwind CSS v4 + PostCSS
- **محرك PWA:** `vite-plugin-pwa` مع Workbox Runtime Caching
- **إدارة الحالة:** Zustand مع تخزين محلي آمن للرموز المميزة (Bearer Tokens)
- **الشبكة والـ API:** Axios مع Interceptors لمعالجة التوثيق، انتهاء الجلسات (401)، والأخطاء (403/500)
- **التوجيه (Routing):** React Router DOM v7 بنظام Lazy Loading وحماية المسارات حسب الصلاحيات (`ProtectedRoute`)
- **الأيقونات:** Lucide React

---

## 📂 بنية المشروع (`src/`)

```
src/
├── app/                  # إعدادات التطبيق والموجّه العام (Router)
├── assets/               # الأصول الرسومية والشعارات
├── components/
│   ├── auth/             # مكونات تسجيل الدخول بالهاتف والـ OTP
│   ├── layout/           # الهيدر، القائمة السفلية للجوال، القائمة الجانبية للشاشات الكبيرة
│   └── ui/               # مكونات الواجهة الفاخرة (Card, Button, Input, Badge, Skeleton, ...)
├── features/             # الميزات الميدانية (Parent, Teacher, Staff, Admin)
├── pages/                # الصفحات المستقلة (Login, Dashboard, Profile, NotFound, ...)
├── services/             # طبقة الاتصال بـ API المنصة (Axios Services)
├── store/                # مستودعات الحالة (useAuthStore, useAppStore)
├── styles/               # إعدادات خط Cairo وتنسيقات Tailwind
├── types/                # تعريفات TypeScript الصارمة لنماذج البيانات
└── utils/                # أدوات التنسيق (formatCurrency بالتطوير التونسي TND، التواريخ، الهواتف)
```

---

## 🚀 التشغيل والتطوير محلياً (Local Development)

### 1. المتطلبات:
- Node.js (v18+)
- npm أو pnpm

### 2. التثبيت والتشغيل:
```bash
cd C:\laragon\www\providence-pwa

# تثبيت الحزم
npm install

# تشغيل خادم التطوير مع فتح الوصول للشبكة المحلية (تجربة الجوال عبر WiFi)
npm run dev
```

الوصول المحلي: `http://localhost:5173`

### 3. فحص الأنماط وبناء نسخة الإنتاج:
```bash
# فحص الـ Types
npx tsc --noEmit

# بناء مجلد الإنتاج النهائي
npm run build

# معاينة بناء الإنتاج محلياً
npm run preview
```

ينتج عن أمر `npm run build` مجلد `dist/` جاهز للنشر الفوري.

---

## 🌐 دليل النشر على خادم الإنتاج (VPS Deployment)

المسار المستهدف على السيرفر: `/var/www/providence-pwa`

### 1. إعداد المسار على السيرفر:
```bash
sudo mkdir -p /var/www/providence-pwa
sudo chown -R www-data:www-data /var/www/providence-pwa
```

### 2. رفع الملفات أو سحب المستودع:
```bash
# من جهاز التطوير عبر rsync أو git
rsync -avz --delete dist/ root@72.60.91.44:/var/www/providence-pwa/dist/
```

### 3. ضبط إعدادات Nginx:
أنشئ ملف الإعداد: `/etc/nginx/sites-available/providence-pwa`

```nginx
server {
    listen 80;
    server_name app.laprovidencemfondationmnrh.cloud;

    root /var/www/providence-pwa/dist;
    index index.html;

    # تفعيل ضغط Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript image/svg+xml;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # تخزين مؤقت طويل للأصول الثابتة غير المتغيرة
    location ~* \.(?:css|js|woff2?|svg|png|jpg|jpeg|gif|ico)$ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        access_log off;
    }

    # التأكد من عدم تخزين Service Worker لضمان التحديث التلقائي
    location ~* (sw\.js|registerSW\.js|manifest\.webmanifest)$ {
        expires -1;
        add_header Cache-Control "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0";
    }

    # ترويسات الأمان
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
```

### 4. تفعيل الموقع وإصدار شهادة SSL (Let's Encrypt):
```bash
sudo ln -s /etc/nginx/sites-available/providence-pwa /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# إصدار شهادة HTTPS
sudo certbot --nginx -d app.laprovidencemfondationmnrh.cloud
```

---

## 🔒 الأمان وحماية البيانات

- الرموز المميزة (Sanctum Tokens) تُحفظ بأمان في `localStorage` مع التحقق من صلاحيتها عند كل عملية إقلاع.
- حماية مسارات العميل عبر التحقق المزدوج من الدور (`role`) ومصفوفة الصلاحيات الصادرة من الخادم (`permissions`).
- لا يتم تمرير أي بيانات حساسة للواجهة غير المصرح للمستخدم برؤيتها، تطبيقاً لمبدأ Server-Side Least Privilege في منصة Providence الأساسية.
