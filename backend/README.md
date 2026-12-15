# Tea App — backend

Backend учебного проекта написан на Python. Он предоставляет JSON-RPC API для карточек чая и хранит данные в SQLite.

## Технологии

- Python 3.10+; в Docker используется Python 3.12.
- FastAPI и Uvicorn.
- SQLAlchemy 2 с асинхронными сессиями.
- `aiosqlite` — асинхронный драйвер SQLite.
- Pydantic 2 — валидация входных и выходных данных.
- Alembic — миграции схемы БД.
- pytest, pytest-asyncio и HTTPX — тесты.
- Ruff — линтинг и форматирование.

## Локальный запуск

Все команды выполняются из каталога `backend`. Отдельный сервер БД и Docker для локальной разработки не требуются.

```bash
python -m venv .venv
source .venv/Scripts/activate  # Git Bash в Windows
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Для PowerShell активация окружения выполняется командой `.venv\Scripts\Activate.ps1`.

После запуска доступны:

- API: `http://localhost:8000/api`;
- Swagger UI: `http://localhost:8000/docs`;
- liveness: `http://localhost:8000/health/live`;
- readiness: `http://localhost:8000/health/ready`.

## Запуск в Docker

```bash
docker compose up --build
```

Docker Compose запускает только backend. Перед Uvicorn автоматически выполняется `alembic upgrade head`. SQLite-файл находится в `/app/data/tea.db` и сохраняется в volume `sqlite_data`.

```bash
docker compose down       # остановка с сохранением БД
docker compose down -v    # остановка и удаление локальной БД
```

## Конфигурация

Настройки читаются из переменных окружения:

| Переменная | Значение по умолчанию | Назначение |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite+aiosqlite:///./data/tea.db` | Подключение к SQLite |
| `LOG_LEVEL` | `INFO` | Уровень логирования |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origins локального frontend через запятую |

Пример находится в `.env.example`. Приложение не загружает `.env` автоматически: переменные нужно передать через окружение или Docker Compose.

Локальный файл БД по умолчанию — `backend/data/tea.db`. Каталог `data/` создаётся автоматически и исключён из Git через `.gitignore`.

## Структура базы данных

В БД используется одна таблица `tea`. Связей с другими таблицами сейчас нет.

| Столбец | Тип | Обязательность и значение по умолчанию | Описание |
| --- | --- | --- | --- |
| `id` | `INTEGER` | Primary key, autoincrement | Идентификатор карточки |
| `name` | `VARCHAR(200)` | `NOT NULL` | Название чая |
| `type` | `VARCHAR(20)` | `NOT NULL`, default `green` | Тип чая |
| `rating` | `INTEGER` | `NOT NULL`, default `0` | Оценка от `0` до `5`; `0` означает отсутствие оценки |
| `teaware` | `VARCHAR(20)` | `NOT NULL`, default `gaiwan` | Посуда для заваривания |
| `description` | `TEXT` | `NOT NULL`, default пустая строка | Описание и вкусовые заметки |
| `temperature` | `VARCHAR(50)` | `NOT NULL`, default пустая строка | Рекомендуемая температура, например `75–80 °C` |
| `region` | `VARCHAR(200)` | `NOT NULL`, default пустая строка | Регион или локация |
| `shop` | `VARCHAR(200)` | `NOT NULL`, default пустая строка | Магазин |
| `amount` | `NUMERIC(10, 2)` | `NOT NULL`, default `0`, `>= 0` | Остаток чая в граммах |
| `price_g` | `NUMERIC(10, 2)` | `NOT NULL`, `> 0` | Цена за один грамм |
| `created_at` | `DATE` | `NOT NULL`, default `CURRENT_DATE` | Дата создания карточки |
| `updated_at` | `DATE` | `NOT NULL`, default `CURRENT_DATE` | Дата последнего изменения |
| `favorite` | `BOOLEAN` | `NOT NULL`, default `FALSE` | Признак избранного |

### Ограничения

- `type`: `green`, `white`, `yellow`, `oolong`, `red`, `puer`, `herbal`.
- `teaware`: `gaiwan`, `teapot`, `brewer`, `cup`, `other`.
- `rating`: от `0` до `5` включительно.
- `amount`: неотрицательное число.
- `price_g`: положительное число.

Ограничения проверяются и Pydantic при приёме RPC-параметров, и SQLite на уровне таблицы.

### Соответствие полей API

В таблице используются Python/SQL-имена `created_at` и `updated_at`. В JSON-ответах они преобразуются в `createdAt` и `updatedAt`, как ожидает frontend. Формат дат — `YYYY-MM-DD`.

Поля `amount` и `price_g` передаются в API как десятичные строки JSON без единиц измерения, например `"35.00"` и `"8.50"`. Это сохраняет точность `Decimal`. `amount` выражается в граммах, `price_g` — в денежных единицах за грамм.

## Миграции

Применить все миграции:

```bash
python -m alembic upgrade head
```

Текущие миграции:

- `0001_create_tea_table` — первоначальная таблица;
- `0002_expand_tea_for_frontend` — все поля frontend, переименование `price` в `price_g`, даты и ограничения.

Alembic настроен в режиме `render_as_batch=True`, который учитывает ограничения SQLite на изменение существующих таблиц. Новые изменения схемы выполняются только через миграции.

Для полного сброса локальных данных можно остановить backend, удалить `data/tea.db` и снова выполнить `alembic upgrade head`. Это удалит все карточки.

## JSON-RPC API

Точка входа: `POST /api`.

Сейчас доступны методы:

- `tea.add` — создать карточку;
- `tea.get` — получить карточку по `id`;
- `tea.list` — получить список с `limit` и `offset`;
- `tea.edit` — изменить переданные поля карточки;
- `tea.delete` — удалить карточку по `id` и вернуть удалённый идентификатор.

Пример создания:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tea.add",
    "params": {
      "name": "Дянь Хун",
      "type": "red",
      "rating": 5,
      "teaware": "gaiwan",
      "description": "Красный чай с медовыми нотами",
      "temperature": "90–95 °C",
      "region": "Китай, Юньнань",
      "shop": "Чайная лавка",
      "amount": "100.00",
      "price_g": "12.50",
      "favorite": false
    },
    "id": 1
  }'
```

Пример получения списка:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":2}'
```

Список возвращается в `result.items`. Ошибки JSON-RPC возвращаются в поле `error`; отсутствующая карточка имеет код `-32001` и сообщение `Tea not found`.

## Проверки

Установить dev-зависимости:

```bash
python -m pip install -r requirement/dev.txt
```

Запустить проверки:

```bash
pytest
ruff check app tests migrations
ruff format --check app tests migrations
```

Тесты используют отдельный SQLite-файл `.pytest_cache/tea_test.sqlite3`, применяют к нему реальные миграции и удаляют файл после завершения. Основная БД `data/tea.db` тестами не изменяется.

## Структура backend

- `app/main.py` — FastAPI, логирование и `POST /api`.
- `app/config.py` — переменные окружения и подготовка каталога SQLite.
- `app/health.py` — healthcheck-эндпоинты.
- `app/db/` — базовая ORM-модель, engine и фабрика сессий.
- `app/modules/models/` — Pydantic-модели.
- `app/modules/orm/` — SQLAlchemy-модели.
- `app/modules/controller/` — RPC-обработчики.
- `app/rpc/` — регистрация и диспетчеризация методов.
- `migrations/` — конфигурация и версии Alembic.
- `tests/` — smoke- и интеграционные тесты.
- `Dockerfile` и `docker-compose.yml` — контейнерный запуск.
