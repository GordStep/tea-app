# Tea App — backend

Backend приложения для ведения заметок о чае. Предоставляет JSON-RPC API через
`POST /api`, хранит данные в PostgreSQL и работает на FastAPI, Pydantic 2 и
SQLAlchemy 2 (async).

## Возможности

- карточки чая: создание, чтение, редактирование, удаление, переключение избранного;
- список чаёв с поиском, фильтрами, сортировкой и пагинацией;
- справочники магазинов и регионов (локаций);
- единый формат ошибок JSON-RPC.

Авторизация, пользовательский профиль и интеграция с frontend в текущий этап не
входят. Подробное описание архитектуры, модели данных и всех методов находится
в [agent.md](agent.md).

## Запуск

Полный стек (frontend + backend + PostgreSQL) запускается из корня проекта:

```bash
docker compose up --build
```

Frontend будет доступен на `http://localhost:5173`, запросы `/api` проксируются
через nginx в backend. Команды ниже выполняются из каталога `backend` и поднимают
только backend и PostgreSQL.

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

При изменении схемы учитывайте, что `Base.metadata.create_all` создаёт только
отсутствующие таблицы и не меняет существующие. Для старой базы с прежней
таблицей `tea` (поля `price` и т. п.) нужно выполнить миграцию или пересоздать
volume (`docker compose down -v` удалит данные).

## API

Все методы вызываются через `POST /api`:

```bash
curl -X POST http://localhost:8000/api \
  -H "Content-Type: application/json" \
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
