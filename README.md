# TaskOps Request

Веб-застосунок для масового створення заявок на завдання (точок) у сервісі
`ukr_task_ops_request` (WrFS) на основі довідника завдань `ukr_gis_task_mf_bac_cb`
(ReFS), з попереднім переглядом на карті ArcGIS Enterprise.

Стек: **Vite + TypeScript + ArcGIS Maps SDK for JavaScript v4.31 + Calcite Design
System**. Статична збірка — розгортається на **GitHub Pages** без бекенду; усі
запити до Portal/ReFS/WrFS ідуть напряму з браузера користувача.

---

## 1. Що потрібно налаштувати в ArcGIS Enterprise ПЕРЕД першим запуском

### 1.1. OAuth 2.0 Application у Portal

Client ID вже прописаний у `src/config.ts` (`OAUTH_APP_ID`). Переконайтесь, що
у налаштуваннях цього OAuth-застосунку в Portal (**Content → додаток → Settings
→ Redirect URIs**) додано точну адресу GitHub Pages:

```
https://haloukrainegis.github.io/TaskOPSRequest/
```

⚠️ Client Secret **не використовується і не потрібен** — застосунок працює за
схемою Authorization Code + PKCE (публічний клієнт), яка безпечна для SPA, бо
не вимагає зберігати секрет у коді, доступному в браузері.

### 1.2. CORS на ArcGIS Server

Обидва feature-сервіси мають дозволяти crossdomain-запити з домену GitHub
Pages. У ArcGIS Server Manager: **Site → System → CORS** (або через
`clusterConfig`/`services-config`) додайте:

```
https://haloukrainegis.github.io
```

Без цього кроку браузер блокуватиме запити `query`/`applyEdits` навіть за
наявності дійсного токена.

### 1.3. Права доступу WrFS

Не всі користувачі мають право редагування WrFS — це очікувано і оброблено в
коді: якщо `applyEdits` поверне помилку доступу, користувач побачить
повідомлення "Немає прав на створення завдань" у модальному вікні замість
технічної помилки.

### 1.4. Типи полів WrFS — важливо перевірити

ArcGIS не має нативного типу "boolean". Код надсилає для полів
`taskbook`, `casevac`, `resurvey`, `security_check` значення **0/1**
(`esriFieldTypeSmallInteger`/`esriFieldTypeInteger`). Якщо у вашій схемі ці
поля мають інший тип (наприклад, текстовий домен `"Yes"/"No"`), потрібно
скоригувати перетворення в `src/modules/wrfs.ts` (функція `submitTaskRows`) —
шукайте блок, де формуються `taskbook`, `casevac` тощо.

Поле `date_to` очікується як `esriFieldTypeDate` (epoch milliseconds) —
стандартна поведінка ArcGIS REST API.

### 1.5. Мережевий доступ

GitHub Pages — публічний хостинг, але виклики API йдуть із браузера
конкретного користувача. Якщо `gis.htgoims.org` доступний лише у
внутрішній мережі/VPN підприємства — це нормально: сама сторінка
завантажиться з інтернету, а дані підтягнуться лише коли користувач у
мережі/VPN.

---

## 1.6. Статичні файли Calcite Components (іконки, переклади)

Calcite Components завантажує іконки та тексти локалізації окремими JSON-файлами
під час роботи (не входять у JS-бандл). За замовчуванням бібліотека шукає їх за
шляхом `<base>/assets/...` відносно сторінки.

Щоб не залежати від зовнішнього CDN (може бути недоступний із внутрішньої
мережі/VPN), скрипт `scripts/copy-calcite-assets.mjs` копіює ці файли з
`node_modules/@esri/calcite-components/dist/calcite/assets` у `public/assets` —
Vite сам покладе їх у `dist/assets/...` поруч із рештою білду.

Цей скрипт запускається **автоматично**:
- `postinstall` — одразу після `npm install` / `npm ci`
- `prebuild` — перед `npm run build`

Тобто вручну нічого робити не потрібно — досить, щоб `npm install` пройшов
успішно (в т.ч. і в GitHub Actions). Якщо після деплою в консолі браузера
з'являються 404 на кшталт `assets/icon/plus16.json` — означає, що цей крок з
якоїсь причини не відпрацював; перевірте лог кроку "Install dependencies" в
Actions.

## 2. Локальний запуск (розробка)

```bash
npm install
npm run dev
```

Відкриється `http://localhost:5173`. Для локальної розробки редирект OAuth
теж має бути зареєстрований у Portal (додайте тимчасово
`http://localhost:5173/` до Redirect URIs).

## 3. Білд і розгортання на GitHub Pages

### Варіант А — автоматично (рекомендовано)

1. У налаштуваннях репозиторію: **Settings → Pages → Source → GitHub
   Actions**.
2. Запуште зміни в гілку `main` — спрацює workflow
   `.github/workflows/deploy.yml`, який збере проєкт (`npm run build`) і
   опублікує вміст `dist/` на GitHub Pages.
3. Готовий сайт буде доступний за адресою:
   `https://haloukrainegis.github.io/TaskOPSRequest/`

### Варіант B — вручну

```bash
npm run build
npm run deploy   # публікує dist/ у гілку gh-pages через пакет gh-pages
```
(У такому разі в Settings → Pages оберіть Source → Deploy from branch →
`gh-pages`.)

---

## 4. Структура проєкту

```
src/
  config.ts          — усі URL сервісів, Client ID, мапінг полів (єдине місце для змін)
  main.ts            — точка входу: bootstrap, auth, ініціалізація модулів
  modules/
    auth.ts          — OAuth/SSO вхід через ArcGIS IdentityManager
    refs.ts          — завантаження та кеш довідника task_code з ReFS
    map.ts           — WebMap, маркери заявок, zoom-to-point
    panel.ts         — ліва панель: рядки форми, валідація дублікатів task_code
    table.ts         — нижня таблиця створених заявок (з WrFS), згортання
    modal.ts         — модальне вікно підтвердження + виклик applyEdits
    wrfs.ts          — читання/запис WrFS (query, applyEdits)
  styles/main.css    — дизайн-токени, темна тема, layout
```

## 5. Логіка роботи (коротко)

1. При вході — SSO через Portal, далі один `query()` до ReFS кешує весь
   довідник `task_code` (до ~5000 записів) у пам'яті вкладки.
2. Користувач тисне «Додати завдання» → з'являється рядок з полями: код
   завдання (список з кешу), дата "до", 4 чекбокси.
3. При виборі коду — з кешу підтягуються приховані атрибути (назва, тип,
   область/район/громада/н.п., площа, дата обстеження, широта/довгота) і на
   карті з'являється маркер із наближенням (`view.goTo`).
4. Один і той самий `task_code` не можна обрати у двох рядках одночасно —
   такі варіанти блокуються в списку.
5. Кнопка «Створити» активна, коли є хоча б один повністю заповнений рядок.
   Відкривається модальне вікно з переліком усіх рядків.
6. При підтвердженні генерується один `request_gr_id` (UUID) для всієї
   пачки → виконується `applyEdits({ addFeatures })` до WrFS.
7. Після успіху — рядки зникають з чернетки, нижня таблиця перечитує WrFS
   і показує нові заявки; у разі відмови в правах — показується відповідне
   повідомлення без технічних деталей.
