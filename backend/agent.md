# Tea App — backend

## Назначение

Backend предоставляет JSON-RPC API для работы с карточками чая, магазинами и
регионами. HTTP-точка входа — `POST /api`.

Доступные методы:

- `tea.add`, `tea.get`, `tea.edit`, `tea.delete`, `tea.list`, `tea.toggle_favorite`;
- `shop.add`, `shop.list`;
- `region.add`, `region.list`.

Авторизация реализована по OAuth2 Password Flow и JWT: `POST /auth/register`,
`POST /auth/token`, `GET`/`PATCH /users/me`, `POST /users/me/password`. Все методы
`/api` требуют `Authorization: Bearer <token>`, а данные пользователей
изолированы через `user_id`. Подробный учебный разбор — в `AUTH.md`.

Frontend подключён к API: вход/регистрация, профиль, язык (`ru`/`en`), чай и
справочники работают через backend. Тема оформления пока остаётся локальной.
Fulltext-поиск, миграции и автоматические тесты пока отсутствуют.

Данные хранятся в PostgreSQL. При старте приложение подключается к БД и выполняет
`Base.metadata.create_all`; существующие таблицы при этом не изменяются.

## Инструментарий

- **Python 3.12** — версия в Docker-образе; код также совместим с Python 3.10+.
- **FastAPI** — HTTP-приложение и endpoint `/api`.
- **Uvicorn** — ASGI-сервер для запуска `app.main:app`.
- **Pydantic 2** — модели входных и выходных данных, валидация RPC-параметров.
- **SQLAlchemy 2 (async)** — ORM, запросы и управление асинхронными сессиями.
- **asyncpg** — асинхронный драйвер PostgreSQL.
- **pwdlib[argon2]** — хеширование и проверка паролей (Argon2).
- **PyJWT** — создание и проверка JWT-токенов.
- **python-multipart** — разбор form-data для OAuth2-эндпоинта `/auth/token`.
- **PostgreSQL 17** — база данных в Docker Compose.
- **Docker и Docker Compose** — сборка backend, запуск PostgreSQL и совместный запуск сервисов.
- **Ruff** — конфигурация линтера и форматтера находится в `ruff.toml`; сам Ruff не входит в runtime-зависимости.

Версии Python-зависимостей зафиксированы в `requirements.txt`. Dockerfile использует этот же файл.

## Структура

- `app/main.py` — создание FastAPI-приложения, lifespan, создание таблиц, подключение auth-роутера и защищённый `POST /api`.
- `app/config.py` — настройки окружения: `DATABASE_URL`, `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`.
- `app/security.py` — хеширование паролей, JWT, зависимости `get_current_user` и `get_current_active_user`.
- `app/db/base.py` — базовый класс SQLAlchemy `Base`.
- `app/db/connection.py` — async engine и фабрика сессий `async_session_factory`.
- `app/models.py` — общие входные модели и типы: `InId`, `InFilter`, `NonEmptyName`.
- `app/modules/models/` — Pydantic-модели предметной области:
  - `tea.py` — `TeaType`, `Teaware`, `AddTea`, `EditTea`, `FilterTea`, `OutTea`, `ListTea`;
  - `shop.py` — `AddShop`, `OutShop`, `ListShop`;
  - `region.py` — `AddRegion`, `OutRegion`, `ListRegion`;
  - `user.py` — `RegisterUser`, `OutUser`, `Token`, `TokenData`.
- `app/modules/orm/` — ORM-модели SQLAlchemy:
  - `tea.py` — таблица `tea`;
  - `shop.py` — таблица `shop`;
  - `region.py` — таблица `region`;
  - `user.py` — таблица `users`.
- `app/modules/controller/` — обработчики:
  - `tea.py` — операции с чаем;
  - `shop.py` — операции со справочником магазинов;
  - `region.py` — операции со справочником регионов;
  - `auth.py` — REST-эндпоинты `/auth/register`, `/auth/token`, `/users/me` (`GET`/`PATCH`), `/users/me/password`;
  - `default_data.py` — стартовая библиотека из 8 чаёв, 3 магазинов и 7 регионов, создаваемая при регистрации.
- `app/rpc/registry.py` — реестр методов и декоратор `@rpc`; обработчик может принимать необязательный второй аргумент `current_user`.
- `app/rpc/dispatcher.py` — поиск метода, валидация параметров, передача `current_user`, вызов обработчика и обработка ошибок.
- `app/rpc/errors.py` — исключение `RpcError` для ошибок приложения.
- `AUTH.md` — учебный разбор авторизации с сопоставлением с документацией FastAPI.
- `Dockerfile` — образ backend на `python:3.12-slim`.
- `docker-compose.yml` — сервисы `backend` и `db`, healthcheck PostgreSQL, volume `postgres_data`; подключается корневым `docker-compose.yml`, который добавляет frontend.
- `requirements.txt` — зависимости приложения.
- `.env.example` — пример локальных `DATABASE_URL`, `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`.
- `ruff.toml` — правила Ruff, line length 120, target Python 3.10.

## Модель данных

- `users`:
  - `id` — автоинкрементный идентификатор;
  - `username` — уникальное имя для входа;
  - `email`, `full_name` — необязательные данные профиля;
  - `hashed_password` — хеш пароля Argon2 (сам пароль не хранится);
  - `disabled` — признак отключённого пользователя;
  - `language` — язык интерфейса: `ru` или `en`;
  - `created_at` — дата регистрации.
- `tea`:
  - `id` — автоинкрементный идентификатор;
  - `user_id` — владелец карточки;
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
- `shop`: `id`, `user_id`, `name`, внутренний ключ `name_key` (название в нижнем регистре).
- `region`: `id`, `user_id`, `name`, внутренний ключ `name_key`.

`shop` и `region` уникальны в пределах пользователя: ограничение
`(user_id, name_key)`. Все карточки и справочники принадлежат владельцу;
запросы фильтруются по `current_user.id`, а чужие записи выглядят как
несуществующие (`-32001`). Удаление пользователя каскадно удаляет его данные.

В JSON-RPC магазин и регион передаются и возвращаются названиями (строками), как во
frontend. Неизвестные названия при `tea.add` и `tea.edit` создаются в справочнике
автоматически. Названия сравниваются регистронезависимо через `name_key`, поэтому
уникальность не зависит от локали БД. Поиск чая также работает через `search_key`
и не зависит от локали.

## Конфигурация и база данных

`DATABASE_URL`, `SECRET_KEY` и `ACCESS_TOKEN_EXPIRE_MINUTES` читаются через
`os.getenv` в `app/config.py`.

- Значение по умолчанию для запуска на хосте: `postgresql+asyncpg://tea:tea@localhost:5433/tea`.
- В Docker Compose используется `postgresql+asyncpg://tea:tea@db:5432/tea`, где `db` — имя сервиса PostgreSQL.
- Docker публикует PostgreSQL на хосте на порту `5433` (`${POSTGRES_PORT:-5433}:5432`), чтобы не конфликтовать с локальным PostgreSQL на `5432`.
- `.env.example` является примером. Приложение самостоятельно не загружает `.env`; переменную нужно передать через окружение или Docker Compose.
- `SECRET_KEY` по умолчанию — dev-значение `dev-only-secret-key-change-me`; для production его нужно заменить случайной строкой (`openssl rand -hex 32`). `ALGORITHM` — `HS256`, срок жизни токена по умолчанию — 30 минут.

Локальные параметры PostgreSQL: пользователь `tea`, пароль `tea`, база `tea`, порт на хосте `5433` (внутри Docker-сети — `5432`). Volume `postgres_data` сохраняет данные между перезапусками. Команда `docker compose down -v` удаляет этот volume вместе с данными.

Схема менялась несколько раз: у `tea` больше нет `price`, добавлены новые поля и
таблицы `shop`/`region`, затем таблица `users` и поле `user_id` у
`tea`/`shop`/`region`, а также `users.language`. `create_all` не обновляет уже
существующие таблицы, поэтому старую базу нужно мигрировать или пересоздать
(`docker compose down -v` удалит данные).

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

## Авторизация

- `POST /auth/register` — JSON `username`, `password`, необязательные `email`,
  `full_name`, `language` (`ru`/`en`); создаёт пользователя с Argon2-хешем пароля,
  стартовую библиотеку (8 чаёв, 3 магазина, 7 регионов) в одной транзакции и
  возвращает `OutUser` (`201`), дубликат имени — `409`.
- `POST /auth/token` — OAuth2 Password Flow: form-data `username`, `password`;
  возвращает `{"access_token": "...", "token_type": "bearer"}`.
- `GET /users/me` — профиль текущего пользователя; требует Bearer-токен.
- `PATCH /users/me` — меняет `email`, `full_name`, `language`; `email`/`full_name`
  можно очистить через `null`, `language: null` запрещён.
- `POST /users/me/password` — меняет пароль по `currentPassword` и `newPassword`
  (проверяет текущий, сохраняет новый Argon2-хеш, отвечает `204`).

Схема в `app/security.py`: `OAuth2PasswordBearer(tokenUrl="/auth/token")`,
`pwdlib`/Argon2, PyJWT (HS256, `sub=username`, `exp`), зависимости
`get_current_user` и `get_current_active_user`. `POST /api` защищён через
`Depends(get_current_active_user)`; без токена или с неверным токеном FastAPI
отвечает HTTP `401`, для отключённого пользователя — HTTP `400`. Swagger UI
использует кнопку Authorize и тот же `/auth/token`.

Подробный разбор со ссылками на FastAPI Tutorial — в `AUTH.md`.

## Работа с JSON-RPC

Все методы вызываются через `POST /api` и требуют Bearer-токен. Пример:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":1}'
```

Обработчик принимает аргумент `data`, аннотированный Pydantic-моделью, и
регистрируется через `@rpc("method.name")`. Если обработчику нужен владелец
данных, он объявляет второй аргумент `current_user: User`; декоратор
запоминает это в `RpcMethod.needs_user`, а диспетчер передаёт пользователя из
HTTP-слоя. Диспетчер выполняет `model_validate(params)` и возвращает результат
либо JSON-RPC ошибку. Ошибки приложения выбрасываются как
`RpcError(code, message, data)`.

При добавлении нового модуля обработчиков его необходимо импортировать при
инициализации приложения, как `app.modules.controller.tea` в `app/main.py`: без
импорта декораторы не выполнятся, а ORM-модели не попадут в метаданные.

Для работы с БД использовать `async_session_factory`, асинхронные
SQLAlchemy-запросы и контекстный менеджер сессии. Связи `Tea.shop` и `Tea.region`
загружаются через `selectinload`; ORM-объекты преобразуются в выходные
Pydantic-модели в контроллере. Все запросы к данным пользователя должны
фильтроваться по `current_user.id`; `user_id` из параметров клиента не
принимается.

### Методы

Все методы ниже работают только с данными текущего пользователя. Чужие карточки
и справочники не видны и при обращении по `id` возвращают `-32001`.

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

Вход: `{ "name": string }`. Если название уже есть у текущего пользователя без
учёта регистра, возвращается существующая запись; иначе создаётся новая.
Возвращает `{ "id", "name" }`.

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
сериализуются как `createdAt` и `updatedAt`, а поля пользователя — как
`fullName`/`createdAt` (через alias-генератор Pydantic). Frontend работает с
`amount` как с числом граммов и сам добавляет единицы измерения при отображении.

### Коды ошибок

- HTTP `401` и `WWW-Authenticate: Bearer` — нет токена или токен невалиден/истёк;
- HTTP `400 Inactive user` — пользователь отключён;
- `-32600` — некорректный JSON-RPC-запрос (например, `method` не строка);
- `-32601` — метод не найден;
- `-32602` — некорректные параметры, в том числе ошибки Pydantic и неизвестное поле сортировки;
- `-32603` — непредвиденная внутренняя ошибка (подробности пишутся в лог, клиенту не отдаются);
- `-32001` — чай не найден или принадлежит другому пользователю (`tea.get`, `tea.edit`, `tea.delete`, `tea.toggle_favorite`).

## Правила разработки

- Соблюдать существующее разделение: Pydantic-модели в `modules/models`, таблицы в `modules/orm`, операции в `modules/controller`.
- Не использовать сырой SQL и подстановку пользовательских значений в SQL-строки. Значения передавать через ORM/связанные параметры, поля сортировки брать только из белого списка. Подробнее — в `../SECURITY.md`.
- Новые runtime-зависимости добавлять в `requirements.txt`; после изменения зависимостей пересобирать Docker-образ.
- Не размещать секреты в репозитории и не выводить полный `DATABASE_URL` в логи.
- Учитывать, что `create_all` создаёт отсутствующие таблицы, но не обновляет существующую схему. Перед изменением схемы на уже развёрнутой БД нужна миграция.
- Новые пользовательские таблицы должны содержать `user_id`, а запросы — фильтроваться по `current_user.id`. Не принимать `user_id` из входных параметров. Авторизация разобрана в `AUTH.md`.
- Frontend уже использует этот API через `frontend/src/api/client.ts`; при изменении контракта обновлять и frontend, и документацию.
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
`/docs`, `POST /auth/register`, `POST /auth/token`, `GET /users/me`,
`PATCH /users/me`, `POST /users/me/password`, затем с Bearer-токеном `shop.add`,
`region.add`, `tea.add`, `tea.get`, `tea.edit`, `tea.list` с фильтрами и
пагинацией, `tea.toggle_favorite`, `tea.delete`, `shop.list`, `region.list`.
Отдельно проверить `401` без токена и недоступность чужих карточек для второго
пользователя. UI-сценарий: язык, регистрация, добавление справочников и чая,
профиль, смена пароля, выход и повторный вход. Изменения Docker Compose
дополнительно проверять через `docker compose config` и запуск на чистом volume.
