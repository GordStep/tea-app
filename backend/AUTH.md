# Авторизация Tea App — учебный разбор

Документ объясняет, как в проекте устроена авторизация по материалам
FastAPI:

- [Безопасность](https://fastapi.tiangolo.com/ru/tutorial/security/)
- [Получить текущего пользователя](https://fastapi.tiangolo.com/ru/tutorial/security/get-current-user/)
- [OAuth2 с паролем и Bearer](https://fastapi.tiangolo.com/ru/tutorial/security/simple-oauth2/)
- [OAuth2 с паролем, хешированием и JWT](https://fastapi.tiangolo.com/ru/tutorial/security/oauth2-jwt/)

## Коротко о схеме

1. Клиент регистрируется: `POST /auth/register` с JSON `username` и `password`.
2. Клиент отправляет `username` и `password` **формой** на `POST /auth/token`
   (OAuth2 Password Flow). В ответ приходят `access_token` и `token_type: "bearer"`.
3. Клиент передаёт токен в заголовке `Authorization: Bearer <токен>`.
4. FastAPI проверяет подпись и срок JWT, достаёт пользователя из БД и передаёт
   его в защищённый endpoint.
5. `/api` (JSON-RPC) защищён этим же токеном. Текущий пользователь передаётся
   из HTTP-слоя в диспетчер JSON-RPC.
6. Каждая карточка чая и каждый магазин/регион принадлежат пользователю
   (`user_id`). Чужие записи не видны и выглядят как «не найдено».

## Где что лежит

| Файл | Роль |
| --- | --- |
| `app/config.py` | `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `DATABASE_URL` |
| `app/security.py` | хеширование паролей, JWT, зависимости `get_current_user` и `get_current_active_user` |
| `app/modules/orm/user.py` | ORM-таблица `users` |
| `app/modules/models/user.py` | Pydantic-модели `RegisterUser`, `OutUser`, `Token`, `TokenData` |
| `app/modules/controller/auth.py` | REST-эндпоинты `/auth/register`, `/auth/token`, `/users/me` |
| `app/modules/controller/default_data.py` | стартовая библиотека из 8 чаёв, 3 магазинов и 7 регионов при регистрации |
| `app/main.py` | подключение auth-роутера и защита `/api` |
| `app/rpc/registry.py` | поддержка обработчиков с необязательным `current_user` |
| `app/rpc/dispatcher.py` | передача `current_user` в обработчик |
| `app/modules/controller/tea.py`, `shop.py`, `region.py` | фильтрация данных по владельцу |

## Разбор по шагам

### 1. Модель пользователя

`app/modules/orm/user.py`:

- `id` — первичный ключ;
- `username` — уникальное имя для входа;
- `email`, `full_name` — необязательные данные профиля;
- `hashed_password` — **только хеш** пароля, не сам пароль;
- `disabled` — признак отключённого пользователя;
- `created_at` — дата регистрации.

Уникальность `username` обеспечивает БД. Pydantic-модель `RegisterUser`
проверяет длину имени и пароля, а `OutUser` не содержит хеш пароля и
сериализует даты в camelCase (`createdAt`).

### 2. Хеширование паролей

В `app/security.py`:

```python
password_hash = PasswordHash.recommended()
DUMMY_HASH = password_hash.hash("dummypassword")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return password_hash.hash(password)
```

`pwdlib` с Argon2 создаёт разные хеши даже для одинаковых паролей и позволяет
проверять пароль без его хранения. Пароль в открытом виде никуда не
записывается.

`DUMMY_HASH` нужен в `authenticate_user`: если пользователя с таким именем нет,
проверка всё равно выполняется над фиктивным хешем. Так время ответа для
существующего и несуществующего имени примерно одинаковое, и по таймингу
сложнее определить, зарегистрирован ли пользователь.

### 3. Получение пользователя и проверка пароля

```python
async def get_user(username: str) -> User | None:
    async with async_session_factory() as session:
        return await session.scalar(select(User).where(User.username == username))


async def authenticate_user(username: str, password: str) -> User | None:
    user = await get_user(username)
    if user is None:
        verify_password(password, DUMMY_HASH)
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
```

Ошибка «пользователь не найден» и ошибка «неверный пароль» снаружи выглядят
одинаково: `401 Incorrect username or password`. Это не даёт перечислять
пользователей.

### 4. JWT-токен

```python
def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta is None:
        expires_delta = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
```

В токен кладётся `sub=username` и срок действия `exp`. JWT **не шифрует**
данные, а только подписывает их: прочитать содержимое можно, но подменить его
без `SECRET_KEY` нельзя. `SECRET_KEY` читается из окружения в
`app/config.py`. Для локального запуска есть dev-значение
`dev-only-secret-key-change-me`; в production его обязательно нужно заменить.

Сгенерировать ключ:

```bash
openssl rand -hex 32
# или
python -c "import secrets; print(secrets.token_hex(32))"
```

### 5. Эндпоинт выдачи токена

`app/modules/controller/auth.py`:

```python
@router.post("/auth/token", response_model=Token)
async def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Token:
    ...
```

`OAuth2PasswordRequestForm` требует, чтобы `username` и `password` пришли
формой (`application/x-www-form-urlencoded`). Для этого нужен пакет
`python-multipart` в `requirements.txt`. По спецификации OAuth2 ответ содержит
`access_token` и `token_type: "bearer"`.

### 6. `OAuth2PasswordBearer` и зависимости

```python
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")
```

`oauth2_scheme` читает заголовок `Authorization: Bearer ...` и возвращает
строку токена. Если заголовка нет или он неправильного формата, FastAPI сам
отвечает `401` и добавляет `WWW-Authenticate: Bearer`.

`get_current_user`:

- декодирует JWT с проверкой подписи и `exp`;
- проверяет, что `sub` — строка;
- ищет пользователя в БД;
- при любой проблеме отвечает `401 Could not validate credentials`.

`get_current_active_user` дополнительно проверяет `disabled` и отвечает
`400 Inactive user`. Это соответствует примеру из туториала.

### 7. Защита `/api` и передача пользователя в JSON-RPC

В `app/main.py`:

```python
@app.post("/api")
async def api(
    request: dict,
    current_user: Annotated[User, Depends(get_current_active_user)],
):
    ...
    result, error = await dispatch(method, params, current_user)
```

FastAPI внедряет пользователя через `Depends`, как в туториале. Но обработчики
JSON-RPC — не обычные path operations: они лежат в реестре `@rpc`. Поэтому
`current_user` передаётся дальше явно.

В `app/rpc/registry.py` декоратор теперь разрешает второй параметр
`current_user`:

```python
@rpc("tea.add")
async def add(data: AddTea, current_user: User) -> OutTea:
```

Диспетчер смотрит на `RpcMethod.needs_user` и вызывает обработчик либо с
`current_user`, либо без него. Так JSON-RPC сохраняет свою структуру
(`models`/`orm`/`controller`), но получает того же пользователя, что и
REST-эндпоинты.

### 8. Изоляция данных

У таблиц `tea`, `shop`, `region` есть поле `user_id` — внешний ключ на
`users.id` с `ON DELETE CASCADE`.

- `tea.add`, `shop.add`, `region.add` записывают `current_user.id`;
- `tea.list`, `shop.list`, `region.list` добавляют условие
  `user_id == current_user.id`;
- `tea.get`, `tea.edit`, `tea.delete`, `tea.toggle_favorite` проверяют
  владельца через `_ensure_owned`; чужая карточка возвращает `-32001`
  «Tea not found»;
- магазины и регионы уникальны в пределах пользователя:
  `UniqueConstraint("user_id", "name_key")`, а не глобально.

Так пользователь не может прочитать, изменить или удалить чужие данные, даже
если знает числовой `id`.

### 9. Регистрация, профиль и язык

- `POST /auth/register` — принимает JSON, проверяет имя/пароль, сохраняет
  Argon2-хеш и выбранный язык (`ru`/`en`), возвращает `201` и `OutUser` без
  пароля. Дубликат имени — `409`. В той же транзакции создаётся стартовая
  библиотека из 8 чаёв, 3 магазинов и 7 регионов — данные лежат в
  `app/modules/controller/default_data.py`.
- `GET /users/me` — защищён `get_current_active_user`, возвращает профиль.
- `PATCH /users/me` — обновляет `email`, `full_name` и/или `language`.
  В JSON frontend использует camelCase (`fullName`); `email`/`fullName` можно
  очистить через `null`, а `language: null` запрещён валидацией.
- `POST /users/me/password` — принимает `currentPassword` и `newPassword`,
  проверяет текущий пароль, сохраняет новый Argon2-хеш и отвечает `204`.
  Неверный текущий пароль — `400`.
- Язык хранится в `users.language`; frontend при смене языка авторизованного
  пользователя вызывает `PATCH /users/me`, а для гостя — сохраняет выбор в
  `localStorage`.
- В Swagger UI есть кнопка **Authorize**: введите `username` и `password`,
  Swagger сам получит токен через `/auth/token` и будет подставлять Bearer в
  защищённые запросы.

## Как проверить вручную

Через nginx frontend-контейнера (`http://localhost:5173`) доступны `/api`,
`/auth`, `/users`; напрямую backend — на `http://localhost:8000`.

1. Зарегистрироваться:

   ```bash
   curl -X POST http://localhost:8000/auth/register \
     -H "Content-Type: application/json" \
     -d '{"username":"alice","password":"secret123"}'
   ```

2. Получить токен:

   ```bash
   curl -X POST http://localhost:8000/auth/token \
     -H "Content-Type: application/x-www-form-urlencoded" \
     -d "username=alice&password=secret123"
   ```

3. Проверить профиль и обновить данные:

   ```bash
   curl http://localhost:8000/users/me \
     -H "Authorization: Bearer <ACCESS_TOKEN>"

   curl -X PATCH http://localhost:8000/users/me \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <ACCESS_TOKEN>" \
     -d '{"fullName":"Alice","email":"alice@example.com","language":"en"}'
   ```

4. Сменить пароль:

   ```bash
   curl -X POST http://localhost:8000/users/me/password \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <ACCESS_TOKEN>" \
     -d '{"currentPassword":"secret123","newPassword":"newsecret123"}'
   ```

5. Вызвать JSON-RPC:

   ```bash
   curl -X POST http://localhost:8000/api \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <ACCESS_TOKEN>" \
     -d '{"jsonrpc":"2.0","method":"tea.list","params":{},"id":1}'
   ```

Без токена `/api` вернёт `401`. Второй пользователь получит свою стартовую
библиотеку и `-32001` при попытке открыть карточку первого.

Frontend (`http://localhost:5173`) использует эти же эндпоинты через nginx:
страницы входа/регистрации, профиль, смена языка и пароля, а также JSON-RPC
для карточек и справочников.

## Ограничения и что изучить дальше

Сейчас реализован базовый учебный вариант:

- выход выполняется только на клиенте удалением токена; нет refresh-токенов и
  отзыва уже выданных JWT (в том числе после смены пароля);
- нет подтверждения email, восстановления пароля и ограничения частоты попыток;
- регистрация открыта всем;
- нет ролей и OAuth2 scopes;
- при изменении схемы БД нужна миграция или пересоздание volume
  (`docker compose down -v` удаляет данные);
- `SECRET_KEY` по умолчанию dev-значение, в production его нужно заменить.

Следующие темы FastAPI для самостоятельного изучения: OAuth2 scopes, refresh
tokens, хранение токенов на клиенте, CORS и rate limiting.
