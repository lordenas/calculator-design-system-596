# Чеклист SEO при добавлении нового калькулятора

При добавлении нового калькулятора применяйте те же SEO-правила, что и к существующим. Ниже — список шагов.

## 1. Данные и маршрут

- **shared/calculator-data.ts**
  - Добавить запись в `calculatorMetadata`: `name`, `description`, `searches` (ключевые запросы). Опционально: `ogImagePath` (если не используем общую схему по языкам).
  - Добавить калькулятор в нужную категорию в `calculatorsByCategory` (с `path`, если есть отдельный URL).
  - Задать доступ по странам в `calculatorCountryAvailability` (например `["ru"]` только для РФ или `allCountries`).

- **Маршрут**
  - Либо отдельная страница: `app/[lang]/[country]/<slug>/page.tsx`.
  - Либо общий роут: `app/[lang]/[country]/calculator/[id]/page.tsx` (тогда id должен быть ключом в `calculatorMetadata`).

## 2. Метаданные страницы (generateMetadata)

В `generateMetadata` для страницы калькулятора обязательно:

- **title** — из `t('calculatorNames.<id>')` с fallback на `calculatorMetadata[id].name`.
- **description** — из `t('calculatorDescriptions.<id>')` с fallback на `metadata.description`.
- **keywords** — `metadata?.searches` или fallback.
- **alternates**
  - **canonical** — полный URL страницы.
  - **languages** — `buildAlternateLanguages(siteUrl, pathSegment, country, lang)` (hreflang).
- **Open Graph и Twitter** — через `buildCalculatorSocialMetadata({ title, description, url, lang, imagePath })`.
- **imagePath** — локализованное OG-изображение:  
  `getOgImagePath(calculatorId, resolvedParams.lang)`  
  (файлы вида `og-<calculatorId>-<lang>.png` генерируются скриптом `generate:og`).

Импорты: `buildCalculatorSocialMetadata`, `getOgImagePath` из `app/lib/calculator-metadata.ts`; `buildAlternateLanguages` из `app/lib/alternates.ts`.

## 3. OG-изображения

- В **scripts/generate-og.mjs** добавить `calculatorId` в массив `CALCULATOR_IDS`.
- При необходимости добавить fallback в **CALCULATOR_FALLBACKS** (name/description для языков без перевода).
- После изменения локалей или списка калькуляторов запускать:  
  `npm run generate:og`  
  (или `pnpm run generate:og`).

## 4. Структурированные данные (JSON-LD)

- На странице рендерить **CalculatorStructuredData**: передать `calculatorId`, `name`, `description`, `url`.
- Опционально: свой `faqItems` и/или `howTo` (или конфиг в `calculator-structured-data-config.ts` по `calculatorId` и при необходимости по `lang`).

## 5. Хлебные крошки

- В серверном `page.tsx`: сформировать `breadcrumbItems` (например: «Главная» → название калькулятора), используя `t('breadcrumbs.home')` и название калькулятора.
- В клиентской странице калькулятора: принять проп `breadcrumbItems` и отобразить **VisibleBreadcrumbs** (обычно сразу под Header), обёрнутый в общий контейнер, как на других калькуляторах.

## 6. Локализация

- В **public/locales/<lang>/common.json** для каждого языка добавить:
  - `calculatorNames.<id>` — название калькулятора.
  - `calculatorDescriptions.<id>` — краткое описание (для мета и подсказок).
- Для мультиязычных калькуляторов: все SEO-тексты на странице (формулы, примеры, «Как работает», ключевые запросы) через `t()` с ключами в локалях.
- Для калькуляторов только для РФ (например, НДФЛ, пени, имущественный вычет): SEO-блок может быть только на русском, переводы не обязательны.

## 7. SEO-блок на странице

Внизу страницы калькулятора (по образцу PropertyDeduction, Refinancing и др.):

- **Секция** с `aria-labelledby` и заголовком `<h2>`.
- Краткое описание, при необходимости подзаголовок **«Формула расчёта»** и формула.
- Подзаголовок **«Примеры расчёта»** с 1–3 примерами с числами.
- Подзаголовок **«Как работает калькулятор»** — список шагов (`<ul>`).
- В конце при необходимости абзац с **популярными поисковыми запросами** (ключевые слова).
- Стили: по образцу существующих калькуляторов (`text-sm text-muted-foreground`, `space-y-6` и т.д.).

## 8. Печать и скачивание PDF

- В блоке результата калькулятора предусмотреть кнопки **Печать** и **Скачать PDF** (по образцу PropertyDeductionCalculator, PropertySaleTaxCalculator, PeniCalculator и др.).
- **Реализация:** ref на контейнер с результатом (`resultsCardRef`), `useState(false)` для `isCapturingPdf`, обработчик `handleDownloadPdf`: перед захватом добавить на `document.body` класс **`pdf-capturing`**, после короткой задержки вызвать `exportFullToPdf(ref.current, "<calculator-id>.pdf", 2)` из `@/lib/refinancing-export`, в `finally` снять класс `pdf-capturing`. Кнопку «Скачать PDF» отключать на время формирования (`disabled={isCapturingPdf}`), показывать сообщение «Формирование PDF…» при `isCapturingPdf`. Кнопки и блок «Формирование PDF…» оборачивать/помечать классом **`hide-in-pdf-capture`** (в `app/globals.css` при `body.pdf-capturing .hide-in-pdf-capture` они скрываются, чтобы не попадать в PDF). Кнопки дополнительно в `div` с классом `print:hidden`.
- Иконки: `Printer` и `Download` из `lucide-react`.

## 9. Прочее

- **Один `<h1>`** на странице (обычно название калькулятора), дальше `<h2>`, `<h3>` без пропусков.
- Ссылка «Назад к калькуляторам» (или в категорию) для навигации и внутренней перелинковки.
- При добавлении нового языка: добавить его в `supportedLanguages` (shared/i18n-config) и в скрипт **generate-og.mjs** (SUPPORTED_LANGUAGES), затем перегенерировать OG-картинки.

---

Итог: при добавлении нового калькулятора нужно обновить данные, маршрут, метаданные с hreflang и OG, структурированные данные, хлебные крошки, локали, SEO-блок на странице, кнопки Печать и Скачать PDF в блоке результата и список калькуляторов в скрипте генерации OG.
