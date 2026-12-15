# Tea App — backend

Backend приложения для ведения заметок о чае. Предоставляет JSON-RPC API через
`POST /api`, хранит данные в PostgreSQL и работает на FastAPI, Pydantic 2 и
SQLAlchemy 2 (async).

## Возможности

- регистрация и вход по OAuth2 Password Flow с JWT-токенами;
- редактирование профиля, смена пароля и выбор языка интерфейса (`ru`/`en`);
- карточки чая: создание, чтение, редактирование, удаление, переключение избранного;
- список чаёв с поиском, фильтрами, сортировкой и пагинацией;
- справочники магазинов и регионов (локаций);
- изоляция данных: каждый пользователь видит и меняет только свои карточки и справочники;
- единый формат ошибок JSON-RPC.

Frontend подключён к этому API: вход/регистрация, профиль, язык, чай и
справочники работают через backend. Учебный разбор авторизации — в
[AUTH.md](AUTH.md), описание архитектуры и всех методов — в
[agent.md](agent.md).

## Запуск

Полный стек (frontend + backend + PostgreSQL) запускается из корня проекта:

```bash
docker compose up --build
```

Frontend будет доступен на `http://localhost:5173`, запросы `/api`, `/auth` и
`/users` проксируются через nginx в backend. Команды ниже выполняются из каталога
`backend` и поднимают только backend и PostgreSQL.

```bash
docker compose up --build
```

Backend будет доступен на `http://localhost:8000`, Swagger UI — на
`http://localhost:8000/docs`.

Локальный запуск без Docker:

```bash
docker compose up -d db
python -m venv .venv
source .venv/Scripts/activate  # Git Bash в Windows
python -m pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Адрес подключения задаётся переменной `DATABASE_URL` (см. `.env.example`).
По умолчанию используется `postgresql+asyncpg://tea:tea@localhost:5433/tea`.
Docker публикует PostgreSQL на хосте на порту `5433` (переменная `POSTGRES_PORT`),
чтобы не конфликтовать с локальным PostgreSQL на `5432`.

Для JWT используется `SECRET_KEY` (см. `.env.example`). Локальное dev-значение
`dev-only-secret-key-change-me` задано в `app/config.py` и Docker Compose; для
production сгенерируйте ключ командой `openssl rand -hex 32` и передайте через
окружение. Время жизни токена задаётся `ACCESS_TOKEN_EXPIRE_MINUTES` (по
умолчанию 30 минут).

При изменении схемы учитывайте, что `Base.metadata.create_all` создаёт только
отсутствующие таблицы и не меняет существующие. В текущей схеме есть таблица
`users` (включая `language`), поле `user_id` у `tea`/`shop`/`region`; старую базу
нужно мигрировать или пересоздать (`docker compose down -v` удалит данные).

## Авторизация

- `POST /auth/register` — JSON: `username`, `password`, необязательные `email`,
  `full_name`, `language` (`ru`/`en`). Создаёт пользователя и стартовую
  библиотеку из 8 чаёв, 3 магазинов и 7 регионов.
- `POST /auth/token` — OAuth2 Password Flow, form-data: `username`, `password`.
  Возвращает `access_token` и `token_type: "bearer"`.
- `GET /users/me` — профиль текущего пользователя, требует Bearer-токен.
- `PATCH /users/me` — изменить `email`, `full_name` и/или `language`.
- `POST /users/me/password` — сменить пароль по `currentPassword` и `newPassword`.

Пример:

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"secret123"}'

curl -X POST http://localhost:8000/auth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=alice&password=secret123"
```

В Swagger UI можно нажать **Authorize**, ввести `username`/`password`, а затем
вызывать защищённые операции. Токен передаётся заголовком
`Authorization: Bearer <ACCESS_TOKEN>`.

## API

Все методы JSON-RPC вызываются через `POST /api` и требуют Bearer-токен:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":1}'
```

Методы:

- `tea.add`, `tea.get`, `tea.edit`, `tea.delete`, `tea.list`, `tea.toggle_favorite`;
- `shop.add`, `shop.list`;
- `region.add`, `region.list`.

Пример создания чая:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tea.add",
    "params": {
      "name": "Сенча",
      "type": "green",
      "rating": 5,
      "teaware": "gaiwan",
      "description": "Свежий травянистый вкус",
      "temperature": "75–80 °C",
      "region": "Япония, Удзи",
      "shop": "Чайная лавка",
      "amount": 35
    },
    "id": 2
  }'
```

## Проверки

```bash
python -m compileall -q app
ruff check app
ruff format --check app
```
