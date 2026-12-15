from datetime import date

import pytest
from sqlalchemy import text

from app.db.connection import engine


@pytest.fixture(autouse=True)
async def _clean_tables(test_db):
    async with engine.begin() as connection:
        await connection.execute(text("DELETE FROM tea"))
    yield


async def _rpc(client, method, params, request_id=1):
    response = await client.post(
        "/api",
        json={"jsonrpc": "2.0", "method": method, "params": params, "id": request_id},
    )
    return response


def _tea_payload(**overrides):
    payload = {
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
        "favorite": False,
    }
    return payload | overrides


async def test_tea_crud(client, test_db):
    response = await _rpc(client, "tea.add", _tea_payload())
    assert response.status_code == 200
    created = response.json()["result"]
    tea_id = created["id"]
    assert created["name"] == "Дянь Хун"
    assert created["type"] == "red"
    assert created["rating"] == 5
    assert created["teaware"] == "gaiwan"
    assert created["description"] == "Красный чай с медовыми нотами"
    assert created["temperature"] == "90–95 °C"
    assert created["region"] == "Китай, Юньнань"
    assert created["shop"] == "Чайная лавка"
    assert created["favorite"] is False
    assert created["createdAt"] == date.today().isoformat()
    assert created["updatedAt"] == date.today().isoformat()
    assert created["amount"] == "100.00"
    assert created["price_g"] == "12.50"

    response = await _rpc(client, "tea.get", {"id": tea_id})
    assert response.json()["result"]["name"] == "Дянь Хун"

    response = await _rpc(client, "tea.list", {})
    items = response.json()["result"]["items"]
    assert any(item["id"] == tea_id for item in items)

    response = await _rpc(
        client,
        "tea.edit",
        {"id": tea_id, "name": "Дянь Хун Голд", "price_g": "15.00", "rating": 4, "favorite": True},
    )
    edited = response.json()["result"]
    assert edited["name"] == "Дянь Хун Голд"
    assert edited["rating"] == 4
    assert edited["favorite"] is True
    assert edited["price_g"] == "15.00"

    response = await _rpc(client, "tea.get", {"id": tea_id})
    assert response.json()["result"]["name"] == "Дянь Хун Голд"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("type", "black"),
        ("rating", 6),
        ("teaware", "kettle"),
        ("amount", "-1"),
        ("price_g", "0"),
    ],
)
async def test_tea_rejects_invalid_values(client, test_db, field, value):
    response = await _rpc(client, "tea.add", _tea_payload(**{field: value}))
    assert response.status_code == 200
    assert response.json()["error"]["code"] == -32602


async def test_tea_list_paginates_in_stable_order(client, test_db):
    created_ids = []
    for name in ("Первый", "Второй", "Третий"):
        response = await _rpc(client, "tea.add", _tea_payload(name=name))
        created_ids.append(response.json()["result"]["id"])

    response = await _rpc(client, "tea.list", {"limit": 2})
    assert [item["id"] for item in response.json()["result"]["items"]] == created_ids[:2]

    response = await _rpc(client, "tea.list", {"limit": 2, "offset": 2})
    assert [item["id"] for item in response.json()["result"]["items"]] == created_ids[2:]

    response = await _rpc(client, "tea.list", {})
    assert [item["id"] for item in response.json()["result"]["items"]] == created_ids


async def test_tea_delete(client, test_db):
    response = await _rpc(client, "tea.add", _tea_payload())
    tea_id = response.json()["result"]["id"]

    response = await _rpc(client, "tea.delete", {"id": tea_id})
    assert response.json()["result"] == {"id": tea_id}

    response = await _rpc(client, "tea.get", {"id": tea_id})
    assert response.json()["error"]["code"] == -32001

    response = await _rpc(client, "tea.delete", {"id": tea_id})
    assert response.json()["error"]["code"] == -32001


async def test_tea_get_not_found(client, test_db):
    response = await _rpc(client, "tea.get", {"id": 999999})
    body = response.json()
    assert body["error"]["code"] == -32001
    assert body["error"]["message"] == "Tea not found"


async def test_health_ready(client, test_db):
    response = await client.get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
