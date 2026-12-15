# Tea App — backend

## Назначение

Backend на Python предоставляет JSON-RPC API для карточек чая через `POST /api`. Доступны `tea.add`, `tea.get`, `tea.list`, `tea.edit` и `tea.delete`. Данные хранятся в SQLite; схема управляется Alembic. План оставшихся работ находится в `../plans.md`, структура таблицы подробно описана в `README.md`.

## Инструментарий

- **Python 3.10+**, в Docker — Python 3.12.
- **FastAPI и Uvicorn** — HTTP-приложение и ASGI-сервер.
- **Pydantic 2** — входные и выходные модели, валидация параметров.
- **SQLAlchemy 2 async** — ORM и асинхронные сессии.
- **SQLite + aiosqlite** — локальный файл БД без отдельного сервера.
- **Alembic** — миграции; `render_as_batch=True` обязателен для SQLite.
- **Docker Compose** — необязательный контейнерный запуск backend.
- **pytest, pytest-asyncio, HTTPX** — smoke- и интеграционные тесты.
- **Ruff** — линтинг и форматирование; конфигурация в `ruff.toml`.

Runtime-зависимости находятся в `requirements.txt`, dev-зависимости — в `requirement/dev.txt`.

## Структура

- `app/main.py` — FastAPI, логирование, lifespan и `POST /api`.
- `app/config.py` — `DATABASE_URL`, `LOG_LEVEL`, `CORS_ORIGINS`, создание каталога SQLite.
- `app/health.py` — `/health/live` и `/health/ready`.
- `app/db/base.py` — базовый класс `Base`.
- `app/db/connection.py` — async engine и `async_session_factory`.
- `app/models.py` — общие модели `InId` и `InFilter`.
- `app/exceptions.py` — доменные исключения.
- `app/modules/models/tea.py` — Pydantic-модели и допустимые типы карточки.
- `app/modules/orm/tea.py` — таблица `tea` и ограничения.
- `app/modules/controller/tea.py` — RPC-обработчики.
- `app/rpc/` — реестр и диспетчер JSON-RPC.
- `migrations/` — Alembic-окружение и версии схемы.
- `tests/` — тесты с отдельной SQLite БД.
- `Dockerfile`, `docker-compose.yml` — контейнерный запуск и volume для SQLite.

## База данных и конфигурация

Значение по умолчанию:

```text
DATABASE_URL=sqlite+aiosqlite:///./data/tea.db
```

Локальный файл — `backend/data/tea.db`; каталог создаётся автоматически и игнорируется Git. В Docker используется `sqlite+aiosqlite:////app/data/tea.db` и volume `sqlite_data`. `.env.example` является примером: приложение самостоятельно `.env` не загружает.

Таблица `tea` содержит все поля frontend и `price_g`. В ORM даты называются `created_at` и `updated_at`, в JSON отдаются как `createdAt` и `updatedAt`. `amount` хранится в граммах, `price_g` — цена за грамм; в JSON оба поля передаются десятичными строками для сохранения точности `Decimal`. Точную структуру и ограничения поддерживать в `README.md`.

При изменении схемы создавать Alembic-миграцию, проверять её на SQLite и обновлять ORM, Pydantic-модели, README и тесты. Не изменять схему через `create_all`.

## Запуск

Все команды выполняются из `backend`.

### Локально без Docker

```bash
python -m venv .venv
source .venv/Scripts/activate  # Git Bash в Windows
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Для PowerShell использовать `.venv\Scripts\Activate.ps1`. Backend доступен на `http://localhost:8000`, Swagger UI — на `/docs`.

### Docker Compose

```bash
docker compose up --build
```

Compose запускает только backend и автоматически применяет миграции. `docker compose down` сохраняет volume, `docker compose down -v` удаляет SQLite-файл.

## Работа с JSON-RPC

Обработчик принимает один аргумент `data`, аннотированный Pydantic-моделью, и регистрируется через `@rpc("method.name")`. Новый модуль обработчиков нужно импортировать при инициализации приложения, иначе декораторы не выполнятся.

Для БД использовать `async_session_factory` и асинхронные SQLAlchemy-запросы. ORM-объекты преобразуются в `OutTea` перед возвратом. Не возвращать ORM-объекты напрямую.

Коды ошибок: `-32600` — некорректный запрос, `-32601` — метод не найден, `-32602` — параметры не прошли валидацию, `-32001` — чай не найден, `-32603` — внутренняя ошибка. Traceback неожиданных ошибок остаётся в серверных логах.

## Правила разработки

- Соблюдать разделение Pydantic / ORM / controller / RPC.
- Новые runtime-зависимости добавлять в `requirements.txt`, тестовые — в `requirement/dev.txt`.
- Не помещать SQLite-файлы и секреты в Git.
- После изменения API обновлять примеры в README и тесты.
- После изменения команд, структуры БД или правил работы обновлять `agent.md`, `README.md` и при необходимости `../plans.md`.

## Проверки

```bash
python -m pip install -r requirement/dev.txt
pytest
ruff check app tests migrations
ruff format --check app tests migrations
```

Тесты применяют реальные миграции к `.pytest_cache/tea_test.sqlite3` и удаляют файл после завершения. Основную `data/tea.db` они не используют.

После изменений запуска дополнительно проверить `alembic upgrade head`, старт Uvicorn, `/health/live`, `/health/ready`, `tea.add`, `tea.get`, `tea.list`, `tea.edit` и `tea.delete`. Для Docker дополнительно выполнить `docker compose config` и проверить сохранность volume после перезапуска.
