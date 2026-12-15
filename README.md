# Tea App

Приложение для ведения заметок о чае: React + Vite frontend, FastAPI backend
(JSON-RPC) и PostgreSQL.

## Быстрый запуск через Docker

Требуются Docker Desktop (или Docker Engine) и Docker Compose v2.20+ (используется
`include`).

Из корня проекта:

```powershell
docker compose up --build
```

После запуска:

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api
- Swagger UI: http://localhost:8000/docs
- PostgreSQL: `localhost:5433`, пользователь/пароль/база — `tea`. Порт на хосте
  можно изменить переменной `POSTGRES_PORT` (по умолчанию `5433`, чтобы не
  конфликтовать с локальным PostgreSQL на `5432`).

### Авторизация и профиль

Backend использует OAuth2 Password Flow и JWT. При первом открытии frontend
предлагает зарегистрироваться или войти. После входа доступны:

- личная библиотека чая, избранное и справочники;
- профиль: изменение имени/email, смена пароля;
- переключение языка интерфейса **русский / English**;
- выход из аккаунта.

Под капотом:

1. Регистрация: `POST /auth/register`.
2. Получение токена: `POST /auth/token` (form-data `username`, `password`).
3. Запросы с `Authorization: Bearer <token>` в `/api` и `/users/me`.
4. Профиль: `PATCH /users/me`, смена пароля: `POST /users/me/password`.

В Swagger UI (`http://localhost:8000/docs`) есть кнопка **Authorize**. Каждый
пользователь видит только свои карточки и справочники. Учебный разбор со
ссылками на FastAPI Tutorial и примерами `curl` — в [backend/AUTH.md](backend/AUTH.md).

Остановить стек с сохранением данных:

```powershell
docker compose down
```

Остановить и удалить базу:

```powershell
docker compose down -v
```

Корневой `docker-compose.yml` подключает сервисы `backend` и `db` из
`backend/docker-compose.yml` и добавляет `frontend`. Frontend собирается в
production-сборку Vite и раздаётся nginx; запросы `/api`, `/auth` и `/users`
проксируются в backend. При регистрации backend создаёт стартовую библиотеку из
8 чаёв, 3 магазинов и 7 регионов; дальше её можно менять как обычные данные.

Если нужен только backend без frontend, можно запускать compose из каталога
`backend`:

```powershell
cd backend
docker compose up --build
```

## Документация

- [backend/agent.md](backend/agent.md) — архитектура, модель данных и JSON-RPC API backend.
- [backend/AUTH.md](backend/AUTH.md) — учебный разбор авторизации: OAuth2, JWT, зависимости и изоляция данных.
- [backend/README.md](backend/README.md) — запуск и описание backend.
- [frontend/agent.md](frontend/agent.md) — структура frontend и правила разработки.
- [SECURITY.md](SECURITY.md) — защита от SQL-инъекций и prompt-инъекций, правила для будущих AI-функций.

## Локальная разработка без Docker

- Backend: см. [backend/README.md](backend/README.md).
- Frontend: `cd frontend`, затем `npm ci` и `npm run dev`. Vite проксирует
  `/api`, `/auth`, `/users` на `http://localhost:8000`, поэтому backend должен
  быть запущен.