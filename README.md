# Tea App

Учебное приложение для ведения библиотеки чая. Позволяет создавать и редактировать карточки, указывать параметры заваривания и цену за грамм, добавлять чай в избранное, фильтровать и удалять записи.

## Технологии

- **Frontend:** React 19, TypeScript, Vite, React Router, Oxlint.
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, SQLAlchemy async.
- **База данных:** SQLite через `aiosqlite`, миграции Alembic.
- **API:** JSON-RPC через `POST /api`.

Отдельный сервер БД и Docker для локальной разработки не требуются.

## Требования

- Python 3.10+.
- Node.js 22.12+ и npm.
- Docker с Docker Compose только для необязательного контейнерного запуска backend.

## Запуск backend

Выполнить из каталога `backend`:

```bash
python -m venv .venv
source .venv/Scripts/activate  # Git Bash в Windows
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Для PowerShell активация окружения: `.venv\Scripts\Activate.ps1`.

Backend будет доступен по адресам:

- API: `http://localhost:8000/api`;
- Swagger UI: `http://localhost:8000/docs`;
- healthcheck: `http://localhost:8000/health/live` и `/health/ready`.

Подробная схема БД и API описаны в `backend/README.md`.

## Запуск frontend

Во втором терминале выполнить из каталога `frontend`:

```bash
npm ci
npm run dev
```

Открыть `http://localhost:5173`. Frontend загрузит реальные данные из backend. При недоступном сервере появится сообщение с кнопкой повторного подключения.

## Конфигурация

Значения по умолчанию подходят для локального запуска, поэтому создавать файлы окружения не обязательно.

| Переменная | Расположение | Значение по умолчанию |
| --- | --- | --- |
| `DATABASE_URL` | backend | `sqlite+aiosqlite:///./data/tea.db` |
| `LOG_LEVEL` | backend | `INFO` |
| `CORS_ORIGINS` | backend | `http://localhost:5173,http://127.0.0.1:5173` |
| `VITE_API_URL` | frontend | `http://localhost:8000/api` |

Примеры находятся в `backend/.env.example` и `frontend/.env.example`. Backend не загружает `.env` автоматически; переменные нужно передать через окружение или Docker Compose. Vite загружает `.env` и `.env.local` по стандартным правилам.

## Данные SQLite

Локальные карточки хранятся в `backend/data/tea.db`. Каталог создаётся автоматически при применении миграций и исключён из Git.

Для резервной копии остановите backend и скопируйте `backend/data/tea.db` в отдельное место. Для полного сброса остановите backend, удалите этот файл и выполните `python -m alembic upgrade head` из `backend`. После сброса все карточки будут удалены.

## Запуск backend в Docker

```bash
cd backend
docker compose up --build
```

Compose применяет миграции и запускает backend с volume `sqlite_data`. `docker compose down` сохраняет данные, `docker compose down -v` удаляет SQLite volume.

## Проверки

Backend из каталога `backend`:

```bash
python -m pip install -r requirement/dev.txt
pytest
ruff check app tests migrations
ruff format --check app tests migrations
```

Frontend из каталога `frontend`:

```bash
npm run lint
npm run build
```

Тесты backend используют отдельную SQLite БД в `.pytest_cache` и не изменяют основные данные.

## Структура

- `backend/app/` — FastAPI, RPC, ORM и Pydantic-модели.
- `backend/migrations/` — миграции Alembic.
- `backend/tests/` — smoke- и интеграционные тесты.
- `frontend/src/api/` — JSON-RPC клиент и адаптер данных.
- `frontend/src/pages/` — страницы приложения.
- `frontend/src/components/` — переиспользуемые компоненты.
- `plans.md` — выполненный план завершения проекта.
- `agent.md`, `backend/agent.md`, `frontend/agent.md` — правила и инструкции для разработки.
