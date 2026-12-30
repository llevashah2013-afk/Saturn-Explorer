# PROJECT_STATE — статус и наработки Saturn Explorer 2.0

> Живой документ для агентов и разработчиков. Обновляй при каждом существенном изменении. Парный контекст для агентов — в AGENTS.md.

## Где мы сейчас (31.12.2026)

- **Версия 2.0 полностью собрана в ветке `feature/saturn-explorer-v2`.** PR #1 на main открыт, не смержен: https://github.com/llevashah2013-afk/Saturn-Explorer/pull/1
- **main не тронут**: там остаётся версия 1.0 (монолит script.js), Pages обслуживает её.
- Автор изменений: AI-ассистент (сессия от 30–31.12.2026), аккаунт llevashah2013-afk.

## Что уже сделано (все пункты — в ветке feature/saturn-explorer-v2)

| Область | Состояние | Ключевые файлы |
|---|---|---|
| Модульная архитектура | ✅ 6 модулей вместо монолита; script.js удалён | js/app.js, data-service.js, navigation.js, content.js, quiz.js, saturn.js |
| Данные + схема | ✅ data.json 28,9 КБ; schema draft-07 | data.json, data.schema.json |
| Безопасность | ✅ Без innerHTML; el() с textContent; noopener | js/data-service.js, js/content.js |
| 3D-модель | ✅ Сплюснутость, согласованный наклон 26,73°, радиальные UV колец, щель Кассини, 4 режима, ленивый импорт, пауза RAF, prefers-reduced-motion, dispose, fallback | js/saturn.js, js/app.js |
| Схема колец | ✅ SVG + кликабельные чипы D/C/B/Щель Кассини/A/F | js/content.js, index.html |
| Спутники | ✅ 8 карточек с фактами, орбитами, источниками | js/content.js, data.json |
| Строение | ✅ факт/модель/гипотеза разделены | js/content.js, data.json |
| Миссии | ✅ Pioneer 11 → Dragonfly (NET июль 2028) | data.json |
| Викторина | ✅ 30 вопросов (10/10/10), уровни, перемешивание, localStorage | js/quiz.js, data.json |
| Таблицы | ✅ Характеристики + сравнение с Землёй; без дублей; th в thead | js/content.js |
| SEO | ✅ canonical, OG, Twitter Card, favicon.svg, sitemap.xml, robots.txt | index.html, корень |
| Документация | ✅ README + 9 файлов в docs/ | docs/* |
| Тесты | ✅ 11 юнит-тестов, все проходят | tests/*.mjs, package.json |
| CI | ⚠️ Не записан из-за права workflow; текст в PR #1 и ниже | .github/workflows/ci.yml |

## Проверено реальными прогонами

- `node --check` — все 6 модулей.
- `node --test tests/` — 11/11 pass (прогон по файлам, скачанным из ветки GitHub).
- JSON.parse data.json и data.schema.json.
- Баланс тегов HTML, наличие всех локальных ссылок.
- Против: **не** заявляются Lighthouse, скриншоты, интеграционные тесты — их нет.

## Открытые вопросы и риски

1. **CI-файл отсутствует** (право `workflow` у токена). Решение: добавить вручную содержимое из PR #1. Без него CI в ветке не запускается.
2. **og-image в SVG** — OG-картинку поддержат не все соцсети; замена на PNG 1200×630 (дизайн тот же) — приоритет 2.0.1.
3. **Публикация Pages** — только после согласования владельца и мержа PR.
4. Lighthouse ≥90/≥95 из ТЗ — цель 2.1, пока без прогона.

## План дальше (см. docs/ROADMAP.md)

- 2.0.1: PNG og-image, ручное добавление CI, первый прогон Lighthouse.
- 2.1: локальная копия three.js, галерея снимков NASA, a11y-аудит диктором.
- 2.2: Playwright, ajv в CI, Lighthouse-бейджи.

## Как вести этот документ

- Добавляй строку в таблицу или пункт в «Открытые вопросы» при каждом существенном изменении.
- Строки «Проверено» — только фактические прогоны; ничего не помечать ✅ без прогона.
- История изменений — в docs/CHANGELOG.md, сюда — только текущее состояние.
