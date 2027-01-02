from conftest import CUSTOMER, WORKER


def _accepted(client, worker, customer):
    cid = client.post(
        "/connections", json={"customer_id": customer["user_id"]}, headers=WORKER
    ).json()["id"]
    client.patch(f"/connections/{cid}", json={"status": "accepted"}, headers=CUSTOMER)
    return cid


def _ids(rows):
    return {r["user_id"] for r in rows}


def test_block_hides_both_ways_and_unblock_restores(client, worker, customer):
    wid, custid = worker["user_id"], customer["user_id"]
    cid = _accepted(client, worker, customer)
    client.post(f"/connections/{cid}/messages", json={"body": "hi"}, headers=WORKER)

    assert client.post("/blocks", json={"user_id": wid}, headers=CUSTOMER).status_code == 201
    # idempotent
    assert client.post("/blocks", json={"user_id": wid}, headers=CUSTOMER).status_code == 201

    # the household no longer sees the worker...
    assert wid not in _ids(client.get("/workers/matching", headers=CUSTOMER).json())
    assert wid not in _ids(client.get("/workers", headers=CUSTOMER).json())
    assert client.get(f"/workers/{wid}", headers=CUSTOMER).status_code == 404
    assert client.get("/connections/me", headers=CUSTOMER).json() == []
    # ...and the worker no longer sees the household
    assert custid not in _ids(client.get("/customers/matching", headers=WORKER).json())
    assert custid not in _ids(client.get("/customers", headers=WORKER).json())
    assert client.get(f"/customers/{custid}", headers=WORKER).status_code == 404
    assert client.get("/connections/me", headers=WORKER).json() == []
    # neither can chat
    for h in (WORKER, CUSTOMER):
        assert client.get(f"/connections/{cid}/messages", headers=h).status_code == 404
        r = client.post(f"/connections/{cid}/messages", json={"body": "hello?"}, headers=h)
        assert r.status_code == 404

    blocked = client.get("/blocks", headers=CUSTOMER).json()
    assert [b["user_id"] for b in blocked] == [wid] and blocked[0]["display_name"] == "Sunita"
    # the blocked person doesn't see a list entry, and can't unblock themselves
    assert client.get("/blocks", headers=WORKER).json() == []
    client.delete(f"/blocks/{custid}", headers=WORKER)
    assert client.get("/connections/me", headers=WORKER).json() == []

    assert client.delete(f"/blocks/{wid}", headers=CUSTOMER).status_code == 204
    convo = client.get("/connections/me", headers=WORKER).json()
    assert [c["id"] for c in convo] == [cid]
    msgs = client.get(f"/connections/{cid}/messages", headers=CUSTOMER).json()
    assert [m["body"] for m in msgs] == ["hi"]


def test_blocked_cannot_send_new_request(client, worker, customer):
    wid = worker["user_id"]
    client.post("/blocks", json={"user_id": wid}, headers=CUSTOMER)
    r = client.post("/connections", json={"customer_id": customer["user_id"]}, headers=WORKER)
    assert r.status_code == 404
    r = client.post("/connections", json={"worker_id": wid}, headers=CUSTOMER)
    assert r.status_code == 404


def test_block_validation(client, worker, customer):
    me = client.post("/blocks", json={"user_id": customer["user_id"]}, headers=CUSTOMER)
    assert me.status_code == 422
    nobody = client.post("/blocks", json={"user_id": "no-such-user"}, headers=CUSTOMER)
    assert nobody.status_code == 404
