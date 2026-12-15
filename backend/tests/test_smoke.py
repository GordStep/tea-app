from app.rpc.registry import registry


def test_rpc_methods_registered():
    assert {"tea.add", "tea.get", "tea.list", "tea.edit", "tea.delete"} <= set(registry)


async def test_health_live(client):
    response = await client.get("/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_health_ready_unavailable(client, monkeypatch):
    async def fail():
        raise OSError("db down")

    monkeypatch.setattr("app.health._check_database", fail)

    response = await client.get("/health/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}


async def test_method_not_found(client):
    response = await client.post(
        "/api",
        json={"jsonrpc": "2.0", "method": "tea.missing", "params": {}, "id": 1},
    )
    assert response.status_code == 200
    assert response.json()["error"]["code"] == -32601


async def test_invalid_params(client):
    response = await client.post(
        "/api",
        json={"jsonrpc": "2.0", "method": "tea.add", "params": {}, "id": 1},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["error"]["code"] == -32602
    assert body["error"]["data"]


async def test_edit_rejects_null_name(client):
    response = await client.post(
        "/api",
        json={"jsonrpc": "2.0", "method": "tea.edit", "params": {"id": 1, "name": None}, "id": 1},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["error"]["code"] == -32602
