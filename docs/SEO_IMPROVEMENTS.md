# Рекомендации по улучшению SEO

## Уже реализовано

- **Метаданные**: title, description, keywords, canonical, hreflang (alternates.languages)
- **Open Graph и Twitter**: карточки с изображением (imagePath), размеры 1200×630
- **Sitemap**: динамический sitemap.xml по всем lang/country и калькуляторам
- **robots.txt**: host, sitemap, правила для ботов
- **Структурированные данные**: WebSite + SearchAction (главная), WebApplication, BreadcrumbList, FAQPage, HowTo (калькуляторы), CollectionPage + ItemList (категории)
- **Доступность**: skip link, aria-labelledby у SEO-секций, aria-label у полей
- **Локализация**: переводы SEO-блоков для en, ru, de, pl, uk, fr и др.

---

## Что можно улучшить дальше

### 1. Видимые хлебные крошки (Breadcrumbs)
- **Сейчас**: BreadcrumbList есть только в JSON-LD.
- **Идея**: добавить видимый UI (например, «Главная → Категория → Калькулятор») над контентом на страницах калькуляторов и категорий. Улучшает навигацию и подтверждает структуру для поисковиков.

### 2. Реальный файл OG-изображения
- **Сейчас**: используется константа `/og-default.png`; файл может отсутствовать.
- **Идея**: положить в `public/` изображение 1200×630 (логотип или обложка калькуляторов) или генерировать OG через `opengraph-image.tsx` в Next.js.

### 3. Отдельные OG-изображения по калькуляторам
- В `calculatorMetadata` уже есть необязательное поле `ogImagePath`.
- Можно завести, например, `/og-refinancing.png`, `/og-vat.png` и задать их в `shared/calculator-data.ts` для важных калькуляторов.

### 4. FAQ и HowTo из локалей
- **Сейчас**: дефолтные FAQ/HowTo только на en/ru в коде.
- **Идея**: вынести тексты в `public/locales/*/common.json` (например, `seo.faq.*`, `seo.howTo.*` по калькулятору) и подставлять в CalculatorStructuredData для всех языков.

### 5. Страницы категорий: OG и изображения
- Для `/[lang]/[country]/category/[id]` можно добавить `generateMetadata` с openGraph/twitter и общим или категорийным imagePath, чтобы превью в соцсетях были осмысленными.

### 6. Производительность и Core Web Vitals
- Lazy-load изображений ниже первого экрана (`loading="lazy"` или Next/Image).
- Указать width/height у картинок, чтобы не было layout shift (CLS).
- При необходимости — preload критичных шрифтов в `app/layout.tsx` или `globals.css`.

### 7. Внутренняя перелинковка
- На странице калькулятора добавить блок «Похожие калькуляторы» или ссылки на категорию и главную (частично уже есть «Назад к калькуляторам»).
- На главной и в категориях ссылки уже ведут на калькуляторы — можно усилить анкорами с ключевыми фразами там, где это уместно.

### 8. Семантика и заголовки
- Проверить единую иерархию: один `<h1>` на странице, далее `<h2>`, `<h3>` без пропусков.
- SEO-блоки уже помечены `<section aria-labelledby>` и `<h2>`/`<h3>` — этого достаточно.

### 9. Staging / тестовые окружения
- Если есть отдельный домен для staging, в `generateMetadata` или в layout по `NEXT_PUBLIC_SITE_URL` можно отдавать `<meta name="robots" content="noindex, nofollow">`, чтобы тестовые версии не индексировались.

### 10. Мониторинг
- Подключить Google Search Console и (по желанию) Yandex Webmaster; проверить индексацию sitemap и страниц.
- Следить за Core Web Vitals в Search Console или через PageSpeed Insights.

---

## Внесённые в этом цикле изменения

- Указаны **width/height (1200×630)** для Open Graph image в `buildCalculatorSocialMetadata`, чтобы соцсети корректно обрезали превью.
- Для страниц категорий добавлена разметка **ItemList** внутри CollectionPage: список калькуляторов с позицией, названием и URL — поисковики лучше понимают содержимое категории.
