# Экзамен по правилам НРИ — «Допуск к столу»

Небольшое статическое веб-приложение (без бэкенда и баз данных), которое позволяет мастерам НРИ проверить базовое знание правил у игроков перед стартом партии, а игрокам — быстро освоить ключевые механики на живых игровых ситуациях и получить памятное удостоверение-допуск в формате PNG.

Встроенные системы:
- **Dungeon World** (`dungeon-world`, 48 вопросов, 6 разделов) — на базе открытой лицензии **CC-BY 3.0**.
- **Dungeon World 2** (`dungeon-world-2`, 48 вопросов, 6 разделов) — по открытому плейтесту **Beta v3**.
- **Sword World 1.0** (`sword-world-1`, 48 вопросов, 6 разделов) — учебные сценарные вопросы своими словами.

---

## Как запустить локально

Потребуется установленный **Node.js** (версия 20+ рекомендуется).

```bash
# 1. Установить зависимости
npm install

# 2. Проверить корректность JSON-данных с вопросами
npm run validate-data

# 3. Запустить локальный сервер разработки
npm run dev
```

После запуска откройте в браузере адрес, который выведет Vite (обычно `http://localhost:5173`).

Чтобы собрать финальную статическую версию в папку `dist/`:

```bash
npm run build
```

---

## Как добавить новые вопросы или новую НРИ-систему

Весь контент лежит в обычных JSON-файлах внутри `src/data/systems/` — менять код интерфейса для этого не нужно.

### Добавить вопросы в Dungeon World
1. Откройте `src/data/systems/dungeon-world.json` (правила качества и устройства билетов описаны в `METHODOLOGY.md`).
2. Добавьте новый объект в массив `"questions"`:
   - `"id"` — уникальный строковый идентификатор (например, `"dw-49"`).
   - `"topicId"` — один из ID разделов из массива `"topics"` (`"basics"`, `"combat"`, `"exploration"`, `"gear_magic"`, `"camp_survival"`, `"progress"`).
   - `"scenario"` — короткая игровая ситуация за столом.
   - `"question"` — сам вопрос.
   - `"options"` — массив ровно из 4 вариантов ответа.
   - `"correctIndex"` — индекс правильного ответа (от `0` до `3`).
   - `"explanation"` — короткое понятное пояснение, которое игрок увидит при разборе.
   - `"ruleRef"` — ссылка на раздел правил.
   *(Количество вопросов в теме не ограничено — чем больше база, тем разнообразнее билеты при пересдаче.)*
3. Проверьте файл командой `npm run validate-data`.

### Добавить новую систему (например, Pathfinder, Ктулху, Blades in the Dark)
1. Скопируйте `src/data/systems/dungeon-world.json` в новый файл, например `src/data/systems/blades-in-the-dark.json`.
2. Заполните поля `id`, `name`, `tagline`, `edition`, `diceNotation`, `licenseNotice`, `topics` (количество тем произвольное; у каждой обязательны `id`, `title`, `description`, `tier`: `"basic" | "intermediate" | "advanced"`), `verdicts` (обязателен базовый порог `minPercent: 0` и поля `stamp`, `title`, `subtitle`, `tone`) и `questions` (минимум 1 вопрос в каждой теме; оптимально от 8+ для ротации).
3. При необходимости укажите необязательные поля: `coverImage` (обложку храните в `public/covers/<id>.png` и указывайте как `./covers/<id>.png`), `rulesUrl` и `rulesLinkLabel`.
4. Импортируйте новый JSON и добавьте его в массив `GAME_SYSTEMS` в файле `src/data/systems/index.ts`.
5. Прогоните `npm run validate-data && npm run build`.

---

## Как выложить сайт на GitHub Pages (бесплатно)

В репозитории уже настроен файл `.github/workflows/deploy.yml`, который автоматически собирает и публикует сайт при каждом пуше в ветку `main`.

1. Создайте новый пустой репозиторий на GitHub (без README и `.gitignore`).
2. Если Git ещё не настроен на вашем компьютере, укажите имя и почту:
   ```bash
   git config --global user.name "Ваше Имя"
   git config --global user.email "you@example.com"
   ```
3. Зафиксируйте файлы и отправьте их на GitHub (подставьте свой URL репозитория):
   ```bash
   git add .
   git commit -m "Initial minimal TTRPG rules exam app (Dungeon World)"
   git branch -M main
   git remote add origin https://github.com/<ВАШ_ЛОГИН>/<НАЗВАНИЕ_РЕПО>.git
   git push -u origin main
   ```
4. В настройках репозитория на GitHub откройте **Settings → Pages**.
5. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
6. Через 1–2 минуты во вкладке **Actions** сборка завершится, и там появится публичная ссылка вида `https://<ВАШ_ЛОГИН>.github.io/<НАЗВАНИЕ_РЕПО>/`.

---

## Лицензия контента

- **Dungeon World:** материалы основаны на открытом тексте **Dungeon World** (Sage LaTorra & Adam Koebel, **Creative Commons Attribution 3.0 Unported / CC-BY 3.0**) и открытом русском переводе (Indigo Games / Тамара Персикова): https://vk.ru/wall-29017935_4591.
- **Dungeon World 2:** вопросы составлены по материалам открытого плейтеста **Beta v3** в форме учебных примеров.
- **Sword World 1.0:** учебные сценарные вопросы сформулированы своими словами без копирования защищённых текстов.
