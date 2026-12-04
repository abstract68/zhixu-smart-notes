from __future__ import annotations

import time

from fastapi.testclient import TestClient

from backend.app.main import app


def sample_state(course_id: str = "course-test", title: str = "测试课程"):
    return {
        "courses": [
            {
                "id": course_id,
                "name": title,
                "shortName": "TEST",
                "color": "#6657d9",
                "softColor": "#eeebff",
                "icon": "Sparkles",
            }
        ],
        "notes": [
            {
                "id": f"{course_id}-note",
                "courseId": course_id,
                "title": "React 组件测试",
                "content": "<h2>组件</h2><p>React 使用组件管理状态，并通过虚拟 DOM 更新界面。</p>",
                "excerpt": "React 组件与状态",
                "tags": ["React"],
                "updatedAt": "刚刚",
                "createdAt": "2026-11-16",
                "analysis": None,
                "favorite": False,
            }
        ],
        "reviewRecords": {
            f"{course_id}-note::组件": {
                "status": "learning",
                "confidence": 1,
                "reviewCount": 2,
                "lastReviewedAt": "今天",
            }
        },
    }


def register(client: TestClient, username: str, with_demo_data: bool = False):
    response = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "password": "strong123",
            "displayName": username.title(),
            "withDemoData": with_demo_data,
        },
    )
    assert response.status_code == 201
    return response.json()


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_authentication_and_demo_user():
    with TestClient(app) as client:
        login = client.post(
            "/api/auth/login",
            json={"username": "demo", "password": "zhixu123"},
        )
        assert login.status_code == 200
        payload = login.json()
        assert payload["user"]["username"] == "demo"
        me = client.get("/api/auth/me", headers=auth_headers(payload["token"]))
        assert me.status_code == 200
        assert me.json()["displayName"] == "胥可"
        state = client.get(
            "/api/state",
            headers=auth_headers(payload["token"]),
        ).json()
        assert any(course["id"] == "inbox" for course in state["courses"])


def test_state_round_trip_is_authenticated():
    with TestClient(app) as client:
        auth = register(client, "state_user")
        headers = auth_headers(auth["token"])
        assert client.get("/api/state").status_code == 401

        state = sample_state()
        response = client.put("/api/state", json=state, headers=headers)
        assert response.status_code == 200
        restored = client.get("/api/state", headers=headers).json()
        assert restored["courses"][0]["name"] == "测试课程"
        assert restored["notes"][0]["title"] == "React 组件测试"
        assert restored["reviewRecords"]["course-test-note::组件"]["reviewCount"] == 2


def test_multi_user_data_isolation():
    with TestClient(app) as client:
        user_a = register(client, "alice")
        user_b = register(client, "bob")
        headers_a = auth_headers(user_a["token"])
        headers_b = auth_headers(user_b["token"])

        assert (
            client.put(
                "/api/state",
                json=sample_state("alice-course", "Alice 课程"),
                headers=headers_a,
            ).status_code
            == 200
        )
        assert (
            client.put(
                "/api/state",
                json=sample_state("bob-course", "Bob 课程"),
                headers=headers_b,
            ).status_code
            == 200
        )

        state_a = client.get("/api/state", headers=headers_a).json()
        state_b = client.get("/api/state", headers=headers_b).json()
        assert state_a["courses"][0]["name"] == "Alice 课程"
        assert state_b["courses"][0]["name"] == "Bob 课程"
        assert state_a["courses"][0]["id"] != state_b["courses"][0]["id"]


def test_async_analysis_job():
    with TestClient(app) as client:
        auth = register(client, "analysis_user")
        headers = auth_headers(auth["token"])
        state = sample_state()
        client.put("/api/state", json=state, headers=headers)

        response = client.post(
            "/api/analysis/jobs",
            headers=headers,
            json={
                "noteId": "course-test-note",
                "title": "React 组件测试",
                "content": "<p>React 使用组件管理状态，并通过虚拟 DOM 更新界面。</p>",
                "tags": ["React"],
            },
        )
        assert response.status_code == 202
        job_id = response.json()["id"]

        result = None
        for _ in range(20):
            result = client.get(
                f"/api/analysis/jobs/{job_id}",
                headers=headers,
            ).json()
            if result["status"] in {"succeeded", "failed"}:
                break
            time.sleep(0.1)

        assert result is not None
        assert result["status"] == "succeeded"
        assert result["progress"] == 100
        assert any(item["name"] == "React" for item in result["result"]["concepts"])
        assert result["result"]["relations"]


def test_health():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
