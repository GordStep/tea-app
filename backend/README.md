# Tea App — backend

Backend предоставляет JSON-RPC API для работы с карточками чая. HTTP-точка входа — `POST /api`, Swagger UI — `http://localhost:8000/docs`. Данные хранятся в PostgreSQL, схема управляется миграциями Alembic.

## Требования

- Python 3.10+ (в Docker используется 3.12).
- Docker с Docker Compose.
- Свободные порты `8000` (backend) и `5432` (PostgreSQL).

## Полный запуск в Docker

```bash
cd backend
docker compose up --build
```

Compose поднимает PostgreSQL, ждёт его готовности, применяет миграции и запускает backend. Backend доступен на `http://localhost:8000`.

## Запуск backend на хосте

1. Запустить PostgreSQL. Через Docker:

   ```bash
   docker compose up -d db
   ```

   Либо использовать локально установленный PostgreSQL: пользователь `tea`, пароль `tea`, база `tea`, порт `5432`.

2. Создать и активировать виртуальное окружение.

   Git Bash в Windows:

   ```bash
   python -m venv .venv
   source .venv/Scripts/activate
   ```

   PowerShell:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

   Linux / macOS:

   ```bash
   python -m venv .venv
   source .venv/bin/activate
   ```

3. Установить зависимости:

   ```bash
   python -m pip install -r requirements.txt
   ```

4. Задать адрес БД.

   Git Bash / Linux / macOS:

   ```bash
   export DATABASE_URL=postgresql+asyncpg://tea:tea@localhost:5432/tea
   ```

   PowerShell:

   ```powershell
   $env:DATABASE_URL = "postgresql+asyncpg://tea:tea@localhost:5432/tea"
   ```

5. Применить миграции:

   ```bash
   alembic upgrade head
   ```

6. Запустить сервер из каталога `backend`:

   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

## Проверка запуска

- Swagger UI: `http://localhost:8000/docs`.
- Liveness: `GET /health/live` возвращает `200`, если HTTP-приложение запущено.
- Readiness: `GET /health/ready` выполняет `SELECT 1` к PostgreSQL и возвращает `200`, либо `503`, если БД недоступна.
- Пример JSON-RPC-запроса:

   ```bash
   curl -X POST http://localhost:8000/api \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":1}'
   ```

## Остановка и очистка

```bash
docker compose down      # остановка; данные в volume сохраняются
docker compose down -v   # остановка и удаление volume вместе с данными
```

## Полезные команды

```bash
docker compose up -d --build    # запуск в фоне с пересборкой образа
docker compose logs -f backend  # просмотр логов backend
alembic upgrade head            # применить миграции
alembic revision --autogenerate -m "..."  # создать миграцию после изменения моделей

python -m pip install -r requirement/dev.txt  # установить dev-зависимости
pytest                                        # smoke- и интеграционные тесты
ruff check app                                # линтер
ruff format --check app                       # форматтер
```

## Тесты

Smoke-тесты не требуют БД. Интеграционные тесты используют отдельную БД `tea_test` (по умолчанию), которая создаётся перед прогоном и удаляется после него; адрес можно переопределить через `TEST_DATABASE_URL`. Если PostgreSQL недоступен, интеграционные тесты пропускаются, а smoke-тесты продолжают выполняться.
