from decimal import Decimal

import pytest
from sqlalchemy import text

from app.db.connection import engine


@pytest.fixture(autouse=True)
async def _clean_tables(test_db):
    async with engine.begin() as connection:
        await connection.execute(text("TRUNCATE TABLE tea RESTART IDENTITY"))
    yield


async def _rpc(client, method, params, request_id=1):
    response = await client.post(
        "/api",
        json={"jsonrpc": "2.0", "method": method, "params": params, "id": request_id},
    )
    return response


async def test_tea_crud(client, test_db):
    response = await _rpc(client, "tea.add", {"name": "Дянь Хун", "price": "100.50", "description": "Красный чай"})
    assert response.status_code == 200
    created = response.json()["result"]
    tea_id = created["id"]
    assert created["name"] == "Дянь Хун"
    assert Decimal(str(created["price"])) == Decimal("100.50")

    response = await _rpc(client, "tea.get", {"id": tea_id})
    assert response.json()["result"]["name"] == "Дянь Хун"

    response = await _rpc(client, "tea.list", {})
    items = response.json()["result"]["items"]
    assert any(item["id"] == tea_id for item in items)

    response = await _rpc(client, "tea.edit", {"id": tea_id, "name": "Дянь Хун Голд", "price": "120.00"})
    assert response.json()["result"]["name"] == "Дянь Хун Голд"

    response = await _rpc(client, "tea.get", {"id": tea_id})
    assert response.json()["result"]["name"] == "Дянь Хун Голд"


async def test_tea_get_not_found(client, test_db):
    response = await _rpc(client, "tea.get", {"id": 999999})
    body = response.json()
    assert body["error"]["code"] == -32001
    assert body["error"]["message"] == "Tea not found"


async def test_health_ready(client, test_db):
    response = await client.get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
