# Tea App — backend

## Назначение

Backend предоставляет JSON-RPC API для работы с карточками чая. HTTP-точка входа — `POST /api`. Сейчас доступны методы `tea.add`, `tea.get`, `tea.list` и `tea.edit`.

Данные хранятся в PostgreSQL. Схема управляется миграциями Alembic: перед запуском приложения применяется `alembic upgrade head`. Автоматические тесты пока отсутствуют; дальнейшие доработки описаны в `../plans.md`.

## Инструментарий

- **Python 3.12** — версия в Docker-образе; код также совместим с Python 3.10+.
- **FastAPI** — HTTP-приложение и endpoint `/api`.
- **Uvicorn** — ASGI-сервер для запуска `app.main:app`.
- **Pydantic 2** — модели входных и выходных данных, валидация RPC-параметров.
- **SQLAlchemy 2 (async)** — ORM, запросы и управление асинхронными сессиями.
- **Alembic** — миграции схемы БД; начальная миграция создаёт таблицу `tea`.
- **asyncpg** — асинхронный драйвер PostgreSQL.
- **PostgreSQL 17** — база данных в Docker Compose.
- **Docker и Docker Compose** — сборка backend, запуск PostgreSQL и совместный запуск сервисов.
- **Ruff** — конфигурация линтера и форматтера находится в `ruff.toml`; Ruff входит в dev-зависимости.
- **pytest + pytest-asyncio + httpx** — smoke- и интеграционные тесты; входят в dev-зависимости.

Версии runtime-зависимостей зафиксированы в `requirements.txt`; Dockerfile использует этот же файл. Dev-зависимости — в `requirement/dev.txt`.

## Структура

- `app/main.py` — создание FastAPI-приложения, lifespan и обработка `POST /api`.
- `app/config.py` — настройки окружения, сейчас `DATABASE_URL`.
- `app/health.py` — healthcheck-эндпоинты `/health/live` и `/health/ready`.
- `app/db/base.py` — базовый класс SQLAlchemy `Base`.
- `app/db/connection.py` — async engine и фабрика сессий `async_session_factory`.
- `app/models.py` — общие входные модели, например `InId` и `InFilter`.
- `app/exceptions.py` — доменные исключения, например `TeaNotFoundError`.
- `app/modules/models/` — Pydantic-модели конкретной предметной области.
- `app/modules/orm/` — ORM-модели SQLAlchemy.
- `app/modules/controller/` — RPC-обработчики; операции с чаем находятся в `tea.py`.
- `app/rpc/registry.py` — реестр методов и декоратор `@rpc`.
- `app/rpc/dispatcher.py` — поиск метода, валидация параметров и вызов обработчика.
- `alembic.ini` — конфигурация Alembic.
- `migrations/` — окружение и версии миграций Alembic.
- `Dockerfile` — образ backend на `python:3.12-slim`; перед Uvicorn применяет миграции.
- `docker-compose.yml` — сервисы `backend` и `db`, healthcheck PostgreSQL, volume `postgres_data`.
- `requirements.txt` — runtime-зависимости приложения.
- `requirement/dev.txt` — dev-зависимости для тестов и проверок.
- `pytest.ini` — настройка pytest и pytest-asyncio.
- `tests/` — smoke- и интеграционные тесты.
- `.env.example` — пример локального `DATABASE_URL`.
- `ruff.toml` — правила Ruff, line length 120, target Python 3.10.

## Конфигурация и база данных

`DATABASE_URL` и `LOG_LEVEL` читаются через `os.getenv` в `app/config.py`.

- Значение по умолчанию для запуска на хосте: `postgresql+asyncpg://tea:tea@localhost:5432/tea`.
- В Docker Compose используется `postgresql+asyncpg://tea:tea@db:5432/tea`, где `db` — имя сервиса PostgreSQL.
- `.env.example` является примером. Приложение самостоятельно не загружает `.env`; переменную нужно передать через окружение или Docker Compose.
- `LOG_LEVEL` задаёт уровень логирования приложения, по умолчанию `INFO`.

Локальные параметры PostgreSQL: пользователь `tea`, пароль `tea`, база `tea`, порт `5432`. Volume `postgres_data` сохраняет данные между перезапусками. Команда `docker compose down -v` удаляет этот volume вместе с данными.

## Запуск

Все команды выполняются из каталога `backend`.

### Полный запуск через Docker Compose

```bash
docker compose up --build
```

Backend доступен на `http://localhost:8000`, Swagger UI — на `http://localhost:8000/docs`. Compose ждёт готовности PostgreSQL через `pg_isready` перед запуском backend.

Healthcheck:

- `GET /health/live` возвращает `200`, если HTTP-приложение запущено.
- `GET /health/ready` выполняет `SELECT 1` к PostgreSQL: `200` — БД доступна, `503` — недоступна. Проверка имеет timeout, чтобы не зависать.

В Compose для сервиса `backend` задан healthcheck на `/health/live` через Python `urllib`.

Полезные команды:

```bash
docker compose up -d --build  # запуск в фоне
docker compose logs -f backend
docker compose down           # остановка с сохранением данных
```

### Локальный запуск Uvicorn

1. Запустить PostgreSQL:

   ```bash
   docker compose up -d db
   ```

2. Создать и активировать виртуальное окружение:

   ```bash
   python -m venv .venv
   source .venv/Scripts/activate  # Git Bash в Windows
   ```

   Для PowerShell активация выполняется командой `.venv\Scripts\Activate.ps1`.

3. Установить зависимости:

   ```bash
   python -m pip install -r requirements.txt
   ```

4. Применить миграции:

   ```bash
   alembic upgrade head
   ```

5. Запустить сервер:

   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

Запускать Uvicorn нужно именно из `backend`, чтобы пакет `app` находился в пути импорта. При подключении к другой БД заранее задать `DATABASE_URL` в текущем окружении.

## Работа с JSON-RPC

Все методы вызываются через `POST /api`. Пример:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":1}'
```

Обработчик принимает один аргумент `data`, аннотированный Pydantic-моделью, и регистрируется через `@rpc("method.name")`. Диспетчер выполняет `model_validate(params)` и возвращает результат либо JSON-RPC ошибку.

Коды ошибок: `-32600` — некорректный запрос, `-32601` — метод не найден, `-32602` — некорректные параметры (с деталями валидации), `-32001` — чай не найден, `-32603` — внутренняя ошибка. Неожиданные исключения логируются с traceback на сервере, но клиенту возвращается общее сообщение без внутренних деталей.

При добавлении нового модуля обработчиков его необходимо импортировать при инициализации приложения, как `app.modules.controller.tea` в `app/main.py`: без импорта декораторы не выполнятся и методы не попадут в реестр.

Для работы с БД использовать `async_session_factory`, асинхронные SQLAlchemy-запросы и контекстный менеджер сессии. ORM-объекты преобразуются в выходные Pydantic-модели перед возвратом из обработчика.

## Правила разработки

- Соблюдать существующее разделение: Pydantic-модели в `modules/models`, таблицы в `modules/orm`, операции в `modules/controller`.
- Новые runtime-зависимости добавлять в `requirements.txt`; после изменения зависимостей пересобирать Docker-образ.
- Не размещать секреты в репозитории и не выводить полный `DATABASE_URL` в логи.
- Схема БД изменяется только через миграции Alembic. Для изменений модели создавать миграцию через `alembic revision --autogenerate -m "..."` и проверять сгенерированный SQL перед применением.
- При изменении команд запуска, структуры или правил работы обновлять этот файл и `README.md`.

## Проверки

Установить dev-зависимости:

```bash
python -m pip install -r requirement/dev.txt
```

Smoke-тесты не требуют БД; интеграционные — требуют PostgreSQL и пропускаются, если БД недоступна:

```bash
pytest
```

Для интеграционных тестов используется отдельная БД `tea_test` (по умолчанию), которая создаётся перед тестами и удаляется после них. Адрес можно переопределить через `TEST_DATABASE_URL`.

Проверки стиля:

```bash
ruff check app
ruff format --check app
```

Минимальная проверка синтаксиса без установки зависимостей:

```bash
python -m compileall -q app
```

После изменений запуска и интеграции с БД проверить полный сценарий: запуск PostgreSQL, `alembic upgrade head`, старт backend, `/docs`, `tea.add`, затем `tea.get` и `tea.list`. Изменения Docker Compose дополнительно проверять через `docker compose config` и запуск на чистом volume.
