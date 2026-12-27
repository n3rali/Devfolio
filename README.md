# Devfolio

Портфолио и резюме разработчика из профиля GitHub. Вставьте ссылку на GitHub, допишите учёбу, опыт и навыки — ИИ (DeepSeek) напишет текст на казахском или русском, а вы выберете шаблон и скачаете PDF.

**Сайт:** https://devfolio-eight-kappa.vercel.app

[![Промо-видео Devfolio на казахском, 32 секунды](promo/preview.gif)](promo/devfolio-promo-kk.mp4)

[Смотреть видео со звуком](promo/devfolio-promo-kk.mp4)

Техническое задание: [`docs/superpowers/specs/2026-12-26-devfolio-design.md`](docs/superpowers/specs/2026-12-26-devfolio-design.md)

## Запуск

```bash
cp .env.example .env.local   # вписать DEEPSEEK_API_KEY
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit-тесты (Vitest)
```

## Переменные окружения (только на сервере)

| Переменная | Назначение |
|---|---|
| `DEEPSEEK_API_KEY` | ключ DeepSeek, обязателен |
| `DEEPSEEK_MODEL` | по умолчанию `deepseek-flash` (DeepSeek-V4.1-Flash) |
| `DEEPSEEK_BASE_URL` | по умолчанию `https://api.deepseek.com` |
| `GITHUB_TOKEN` | необязателен: поднимает лимит GitHub API с 60 до 5000 запросов в час |

## Устройство

- `app/[lang]/` — страницы (`kk`, `ru`): главная, форма, результат.
- `app/api/github` — читает открытый профиль GitHub; `app/api/generate` — запрос к DeepSeek, ответ проверяется на сервере.
- `lib/` — логика с тестами: разбор ссылки GitHub, сборка промпта и проверка ответа ИИ, хранилище в `localStorage`.
- `dictionaries/` — все тексты интерфейса на двух языках.

Аккаунтов и базы данных нет: данные лежат в браузере пользователя и отправляются только в DeepSeek для генерации текста.

## Деплой

```bash
npx vercel --prod
```
