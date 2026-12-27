"""Two independent browsers, mocked OAuth and Edge APIs, real Auth SDK and IndexedDB."""

import json
import tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

from scripts.pages import build


def main():
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
        build(
            Path(folder) / "english",
            "https://example.supabase.co",
            "sb_publishable_test",
        )
        server = ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=folder)
        )
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/english/"
        browser = p.chromium.launch(channel="chrome")
        state = {
            "revision": "0",
            "data": {"profile": {}, "cards": {}, "history": []},
            "suffix": None,
        }
        testkey = "dummy_example_1234"

        def mock(route):
            req = route.request
            if "/authorize?" in req.url:
                assert "code_challenge=" in req.url and "provider=google" in req.url
                route.fulfill(status=302, headers={"Location": base + "?code=demo"})
                return
            if "/token?" in req.url:
                assert req.post_data_json["code_verifier"]
                route.fulfill(
                    json={
                        "user": {"id": "person", "email": "test@example.org"},
                        "access_token": "test-session",
                        "refresh_token": "ref",
                        "expires_in": 3600,
                        "token_type": "bearer",
                    }
                )
                return
            assert req.headers["authorization"] == "Bearer test-session"
            action = req.post_data_json["action"]
            body = req.post_data_json["body"]
            if action == "read":
                route.fulfill(json=state)
                return
            if action == "start":
                assert "name" not in body["context"]["profile"]
                route.fulfill(
                    json={"token": "ephemeral", "seconds": 120, "model": "models/test"}
                )
                return
            if action == "review":
                assert body["turns"][0]["text"] == "I have a job."
                route.fulfill(
                    json={
                        "corrections": [],
                        "summary": "Bom trabalho",
                        "next_step": "Practice",
                        "exercises": [],
                        "vocabulary": [
                            {
                                "english": "job",
                                "portuguese": "emprego",
                                "example": "I have a job.",
                                "distractors": ["salário", "promoção"],
                            }
                        ],
                    }
                )
                return
            if action == "key":
                assert body["save"] and body["key"] == testkey
                state["suffix"] = testkey[-4:]
            elif action == "save":
                assert body["revision"] == state["revision"]
                state.update(data=body["data"], revision="updated")
            elif action == "remove":
                state["suffix"] = None
            else:
                raise AssertionError(action)
            route.fulfill(json={})

        def open_page():
            page = browser.new_page(service_workers="block")
            page.set_default_timeout(15000)
            page.on("pageerror", lambda error: print("JS ERROR", error))
            page.route("https://example.supabase.co/**", mock)
            page.goto(base)
            page.wait_for_selector("#login")
            return page

        try:
            one = open_page()
            one.click("#login")
            one.wait_for_selector("#logout")
            assert one.is_hidden("#import")
            assert one.locator("#migrate, #sync").count() == 0
            one.fill("[name=name]", "Ana")
            one.click("#profile .primary")
            one.get_by_text("Perfil salvo.", exact=False).wait_for()
            assert not one.is_checked("#saveKey")
            one.fill("#keyForm input[type=password]", testkey)
            one.check("#saveKey")
            one.click("#validateKey")
            one.click("#terms [value=accept]")
            one.wait_for_selector("#home")
            assert testkey not in one.evaluate("JSON.stringify(localStorage)")
            assert testkey not in json.dumps(state)
            one.evaluate("""async () => {
                const cloud=await import('./static/cloud.js')
                await cloud.request('start',{mode:'Aula guiada',topic:''},'POST')
                await cloud.request('finish',{turns:[{role:'Você',text:'I have a job.'}]},'POST')
            }""")
            two = open_page()
            two.click("#login")
            two.wait_for_selector("#home")
            assert "Ana" in two.inner_text("#hello")
            two.click("[data-page=history]")
            assert "Bom trabalho" in two.inner_text("#history")
            two.click("[data-page=practice]")
            two.locator(".choice", has_text="emprego").click()
            two.get_by_text("Acertou!", exact=False).wait_for()
            assert state["data"]["cards"]["job"]["stage"] == 1
            two.click("[data-page=settings]")
            assert "1234" in two.inner_text("#keyStatus")
            two.on("dialog", lambda d: d.accept())
            with two.expect_download() as download:
                two.click("#export")
            backup = Path(folder) / "folonia.json"
            download.value.save_as(backup)
            assert testkey not in backup.read_text()
            guest = open_page()
            assert guest.is_disabled("#export")
            guest.set_input_files("#backupFile", str(backup))
            guest.click("#confirmImport [value=cancel]")
            assert guest.input_value("[name=name]") == ""
            guest.set_input_files("#backupFile", str(backup))
            guest.click("#confirmImport [value=restore]")
            guest.get_by_text("Progresso restaurado!", exact=False).wait_for()
            guest.reload()
            guest.wait_for_selector("#import")
            assert guest.input_value("[name=name]") == "Ana"
            guest.click("[data-page=history]")
            assert "Bom trabalho" in guest.inner_text("#history")
            guest.click("[data-page=settings]")
            for invalid in (b"{", b'{"profile":{},"cards":{},"history":[]}'):
                guest.set_input_files(
                    "#backupFile",
                    {
                        "name": "invalid.json",
                        "mimeType": "application/json",
                        "buffer": invalid,
                    },
                )
                guest.wait_for_selector("#notice")
                assert guest.is_hidden("#confirmImport")
            guest.reload()
            guest.wait_for_selector("#import")
            assert guest.input_value("[name=name]") == "Ana"
            two.click("#remove")
            two.wait_for_selector("#remove", state="hidden")
            assert not state["suffix"]
        finally:
            browser.close()
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
