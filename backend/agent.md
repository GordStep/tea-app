# Tea App — backend

## Назначение

Backend предоставляет JSON-RPC API для работы с карточками чая, магазинами и
регионами. HTTP-точка входа — `POST /api`.

Доступные методы:

- `tea.add`, `tea.get`, `tea.edit`, `tea.delete`, `tea.list`, `tea.toggle_favorite`;
- `shop.add`, `shop.list`;
- `region.add`, `region.list`.

Авторизация и пользователи пока не реализованы: API общий для всех запросов.
Профиль и тема оформления во frontend остаются локальными. Fulltext-поиск,
миграции и автоматические тесты пока отсутствуют.

Данные хранятся в PostgreSQL. При старте приложение подключается к БД и выполняет
`Base.metadata.create_all`; существующие таблицы при этом не изменяются.

## Инструментарий

- **Python 3.12** — версия в Docker-образе; код также совместим с Python 3.10+.
- **FastAPI** — HTTP-приложение и endpoint `/api`.
- **Uvicorn** — ASGI-сервер для запуска `app.main:app`.
- **Pydantic 2** — модели входных и выходных данных, валидация RPC-параметров.
- **SQLAlchemy 2 (async)** — ORM, запросы и управление асинхронными сессиями.
- **asyncpg** — асинхронный драйвер PostgreSQL.
- **PostgreSQL 17** — база данных в Docker Compose.
- **Docker и Docker Compose** — сборка backend, запуск PostgreSQL и совместный запуск сервисов.
- **Ruff** — конфигурация линтера и форматтера находится в `ruff.toml`; сам Ruff не входит в runtime-зависимости.

Версии Python-зависимостей зафиксированы в `requirements.txt`. Dockerfile использует этот же файл.

## Структура

- `app/main.py` — создание FastAPI-приложения, lifespan, создание таблиц и обработка `POST /api`.
- `app/config.py` — настройки окружения, сейчас `DATABASE_URL`.
- `app/db/base.py` — базовый класс SQLAlchemy `Base`.
- `app/db/connection.py` — async engine и фабрика сессий `async_session_factory`.
- `app/models.py` — общие входные модели и типы: `InId`, `InFilter`, `NonEmptyName`.
- `app/modules/models/` — Pydantic-модели предметной области:
  - `tea.py` — `TeaType`, `Teaware`, `AddTea`, `EditTea`, `FilterTea`, `OutTea`, `ListTea`;
  - `shop.py` — `AddShop`, `OutShop`, `ListShop`;
  - `region.py` — `AddRegion`, `OutRegion`, `ListRegion`.
- `app/modules/orm/` — ORM-модели SQLAlchemy:
  - `tea.py` — таблица `tea`;
  - `shop.py` — таблица `shop`;
  - `region.py` — таблица `region`.
- `app/modules/controller/` — RPC-обработчики:
  - `tea.py` — операции с чаем;
  - `shop.py` — операции со справочником магазинов;
  - `region.py` — операции со справочником регионов.
- `app/rpc/registry.py` — реестр методов и декоратор `@rpc`.
- `app/rpc/dispatcher.py` — поиск метода, валидация параметров, вызов обработчика и обработка ошибок.
- `app/rpc/errors.py` — исключение `RpcError` для ошибок приложения.
- `Dockerfile` — образ backend на `python:3.12-slim`.
- `docker-compose.yml` — сервисы `backend` и `db`, healthcheck PostgreSQL, volume `postgres_data`; подключается корневым `docker-compose.yml`, который добавляет frontend.
- `requirements.txt` — зависимости приложения.
- `.env.example` — пример локального `DATABASE_URL`.
- `ruff.toml` — правила Ruff, line length 120, target Python 3.10.

## Модель данных

- `tea`:
  - `id` — автоинкрементный идентификатор;
  - `name` — название, до 200 символов;
  - `type` — тип чая: `green`, `white`, `yellow`, `oolong`, `red`, `puer`, `herbal`;
  - `rating` — целое число от 0 до 5 (0 — оценка не указана);
  - `teaware` — посуда: `gaiwan`, `teapot`, `brewer`, `cup`, `other`;
  - `description` — описание и вкусовые заметки, до 10 000 символов;
  - `temperature` — рекомендуемая температура заваривания, строка;
  - `region_id`, `shop_id` — ссылки на справочники;
  - `amount` — остаток чая в граммах, целое число от 0;
  - `created_at`, `updated_at` — даты `YYYY-MM-DD`, управляются backend;
  - `favorite` — признак избранного;
  - `search_key` — внутреннее нормализованное поле для регистронезависимого поиска.
- `shop`: `id`, `name`, внутренний уникальный ключ `name_key` (название в нижнем регистре).
- `region`: `id`, `name`, внутренний уникальный ключ `name_key`.

В JSON-RPC магазин и регион передаются и возвращаются названиями (строками), как во
frontend. Неизвестные названия при `tea.add` и `tea.edit` создаются в справочнике
автоматически. Названия сравниваются регистронезависимо через `name_key`, поэтому
уникальность не зависит от локали БД. Поиск чая также работает через `search_key`
и не зависит от локали.

## Конфигурация и база данных

`DATABASE_URL` читается через `os.getenv` в `app/config.py`.

- Значение по умолчанию для запуска на хосте: `postgresql+asyncpg://tea:tea@localhost:5433/tea`.
- В Docker Compose используется `postgresql+asyncpg://tea:tea@db:5432/tea`, где `db` — имя сервиса PostgreSQL.
- Docker публикует PostgreSQL на хосте на порту `5433` (`${POSTGRES_PORT:-5433}:5432`), чтобы не конфликтовать с локальным PostgreSQL на `5432`.
- `.env.example` является примером. Приложение самостоятельно не загружает `.env`; переменную нужно передать через окружение или Docker Compose.

Локальные параметры PostgreSQL: пользователь `tea`, пароль `tea`, база `tea`, порт на хосте `5433` (внутри Docker-сети — `5432`). Volume `postgres_data` сохраняет данные между перезапусками. Команда `docker compose down -v` удаляет этот volume вместе с данными.

Схема изменена по сравнению с первой версией backend: у `tea` больше нет `price`,
добавлены новые поля и таблицы `shop`/`region`. `create_all` не обновляет уже
существующую таблицу, поэтому старую базу нужно мигрировать или пересоздать.

## Запуск

Команды ниже выполняются из каталога `backend` и поднимают backend вместе с
PostgreSQL. Полный стек с frontend запускается из корня проекта командой
`docker compose up --build` (см. корневой `README.md`).

### Запуск backend через Docker Compose

```bash
docker compose up --build
```

Backend доступен на `http://localhost:8000`, Swagger UI — на `http://localhost:8000/docs`. Compose ждёт готовности PostgreSQL через `pg_isready` перед запуском backend.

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

3. Установить зависимости и запустить сервер:

   ```bash
   python -m pip install -r requirements.txt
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

Обработчик принимает один аргумент `data`, аннотированный Pydantic-моделью, и
регистрируется через `@rpc("method.name")`. Диспетчер выполняет
`model_validate(params)` и возвращает результат либо JSON-RPC ошибку. Ошибки
приложения выбрасываются как `RpcError(code, message, data)`.

При добавлении нового модуля обработчиков его необходимо импортировать при
инициализации приложения, как `app.modules.controller.tea` в `app/main.py`: без
импорта декораторы не выполнятся, а ORM-модели не попадут в метаданные.

Для работы с БД использовать `async_session_factory`, асинхронные
SQLAlchemy-запросы и контекстный менеджер сессии. Связи `Tea.shop` и `Tea.region`
загружаются через `selectinload`; ORM-объекты преобразуются в выходные
Pydantic-модели в контроллере.

### Методы

#### `tea.add`

Вход (`AddTea`): `name`, `type`, `teaware`, `description`, `temperature`,
`region`, `shop`, `amount` — обязательны; `rating` (по умолчанию 0) и `favorite`
(по умолчанию `false`) — необязательны.

Возвращает `OutTea`. Строки обрезаются по краям, пустые значения отклоняются,
`rating` должен быть в диапазоне 0..5, `amount` — целым числом от 0.

#### `tea.get`

Вход: `{ "id": number }`. Возвращает `OutTea`. Если чай не найден —
`RpcError` с кодом `-32001`.

#### `tea.edit`

Вход (`EditTea`): `id` и любое непустое подмножество полей `name`, `type`,
`rating`, `teaware`, `description`, `temperature`, `region`, `shop`, `amount`,
`favorite`. Явная передача `null` в изменяемом поле отклоняется с `-32602`.
Даты `created_at`/`updated_at` не принимаются: `updated_at` выставляется backend
в текущую дату при каждом редактировании.

Возвращает `OutTea`.

#### `tea.delete`

Вход: `{ "id": number }`. Удаляет чай и возвращает `null`. Если чай не найден —
ошибка `-32001`.

#### `tea.toggle_favorite`

Вход: `{ "id": number }`. Переключает `favorite` и возвращает обновлённый
`OutTea`. `updated_at` при этом не меняется.

#### `tea.list`

Вход (`FilterTea` наследует `InFilter`):

- `search` — подстрока для поиска по названию и описанию без учёта регистра;
- `types` — список типов чая;
- `teawares` — список посуды;
- `favorite` — `true`/`false`;
- `shop`, `region` — название магазина или региона без учёта регистра;
- `limit`, `offset` — пагинация (`limit` >= 0, `offset` >= 0);
- `order` — словарь «поле → `asc` или `desc`».

Поддерживаемые поля сортировки чая: `id`, `name`, `type`, `teaware`, `rating`,
`amount`, `temperature`, `favorite`, `created_at`/`createdAt`,
`updated_at`/`updatedAt`. По умолчанию сортировка по `id` по возрастанию. Фильтры
комбинируются по логике «И».

Возвращает `{ "items": OutTea[], "total": number }`, где `total` учитывает
фильтры, но не `limit`/`offset`.

#### `shop.add`, `region.add`

Вход: `{ "name": string }`. Если название уже есть без учёта регистра, возвращается
существующая запись; иначе создаётся новая. Возвращает `{ "id", "name" }`.

#### `shop.list`, `region.list`

Вход (`InFilter`): `limit`, `offset`, `order`. Поддерживаемые поля сортировки:
`id`, `name`; по умолчанию — по `name` по возрастанию.

Возвращает `{ "items": [{ "id", "name" }], "total": number }`.

### Формат `OutTea`

```json
{
  "id": 1,
  "name": "Сенча",
  "type": "green",
  "rating": 5,
  "teaware": "gaiwan",
  "description": "Свежий травянистый вкус",
  "temperature": "75–80 °C",
  "region": "Япония, Удзи",
  "shop": "Чайная лавка",
  "amount": 35,
  "createdAt": "2026-12-15",
  "updatedAt": "2026-12-15",
  "favorite": false
}
```

Во входных и выходных моделях используются имена полей в snake_case; в JSON даты
сериализуются как `createdAt` и `updatedAt` (через alias-генератор Pydantic).
Во frontend `amount` и `temperature` пока строки; при интеграции их нужно будет
преобразовать к формату backend (`amount` — целое число граммов).

### Коды ошибок

- `-32600` — некорректный JSON-RPC-запрос (например, `method` не строка);
- `-32601` — метод не найден;
- `-32602` — некорректные параметры, в том числе ошибки Pydantic и неизвестное поле сортировки;
- `-32603` — непредвиденная внутренняя ошибка (подробности пишутся в лог, клиенту не отдаются);
- `-32001` — чай не найден (используется в `tea.get`, `tea.edit`, `tea.delete`, `tea.toggle_favorite`).

## Правила разработки

- Соблюдать существующее разделение: Pydantic-модели в `modules/models`, таблицы в `modules/orm`, операции в `modules/controller`.
- Не использовать сырой SQL и подстановку пользовательских значений в SQL-строки. Значения передавать через ORM/связанные параметры, поля сортировки брать только из белого списка. Подробнее — в `../SECURITY.md`.
- Новые runtime-зависимости добавлять в `requirements.txt`; после изменения зависимостей пересобирать Docker-образ.
- Не размещать секреты в репозитории и не выводить полный `DATABASE_URL` в логи.
- Учитывать, что `create_all` создаёт отсутствующие таблицы, но не обновляет существующую схему. Перед изменением схемы на уже развёрнутой БД нужна миграция.
- Авторизацию и связь карточек с пользователем добавлять в отдельный этап; сейчас таблицы пользователей нет.
- Не добавлять запросы frontend к API без отдельного согласования: frontend пока работает на локальных данных.
- При изменении команд запуска, структуры, методов или правил работы обновлять этот файл и `README.md`.

## Проверки

Автоматических тестов в проекте пока нет. Минимальная проверка синтаксиса:

```bash
python -m compileall -q app
```

Если Ruff установлен в окружении:

```bash
ruff check app
ruff format --check app
```

Ручной сценарий после запуска и интеграции с БД: старт PostgreSQL, старт backend,
`/docs`, `shop.add`, `region.add`, `tea.add`, `tea.get`, `tea.edit`,
`tea.list` с фильтрами и пагинацией, `tea.toggle_favorite`, `tea.delete`,
`shop.list`, `region.list`. Изменения Docker Compose дополнительно проверять через
`docker compose config` и запуск на чистом volume.
