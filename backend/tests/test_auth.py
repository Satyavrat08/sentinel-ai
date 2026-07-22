import pytest


@pytest.mark.asyncio
async def test_health_check(client):
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "sentinel-ai-backend"


@pytest.mark.asyncio
async def test_register_and_login(client):
    register = await client.post("/api/v1/auth/register", json={
        "email": "newuser@sentinel.ai",
        "username": "newuser",
        "password": "SecurePass123!",
        "role": "viewer",
    })
    assert register.status_code == 201
    assert register.json()["email"] == "newuser@sentinel.ai"

    login = await client.post("/api/v1/auth/login", json={
        "email": "newuser@sentinel.ai",
        "password": "SecurePass123!",
    })
    assert login.status_code == 200
    data = login.json()
    assert "access_token" in data
    assert data["user"]["username"] == "newuser"


@pytest.mark.asyncio
async def test_login_invalid_credentials(client, admin_user):
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@sentinel.ai",
        "password": "wrongpassword",
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_me(client, admin_user, admin_headers):
    response = await client.get("/api/v1/auth/me", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["email"] == "admin@sentinel.ai"
    assert response.json()["role"] == "admin"


@pytest.mark.asyncio
async def test_protected_route_without_token(client):
    response = await client.get("/api/v1/alerts")
    assert response.status_code in (401, 403)


@pytest.mark.asyncio
async def test_viewer_cannot_execute_response(client, viewer_user, viewer_headers):
    response = await client.post(
        "/api/v1/response/block-ip",
        json={"ip_address": "1.2.3.4"},
        headers=viewer_headers,
    )
    assert response.status_code == 403
