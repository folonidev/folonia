"""Offline integration test with Chromium's virtual microphone and a stub Live endpoint."""

import os
import subprocess
import sys
import tempfile
import time

from playwright.sync_api import Error, sync_playwright


def main():
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
        url = "http://127.0.0.1:18723"
        server = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "main:app", "--port", "18723"],
            env={
                **os.environ,
                "DATABASE": "sqlite:///" + folder + "/db",
                "ORIGIN": url,
                "GEMINI_API_KEY": "offline-test",
                "SUPABASE_URL": "",
                "SUPABASE_PUBLISHABLE_KEY": "",
            },
        )
        try:
            b = p.chromium.launch(
                channel="chrome",
                args=[
                    "--use-fake-device-for-media-stream",
                    "--use-fake-ui-for-media-stream",
                ],
            )
            page = b.new_page(
                viewport={"width": 1280, "height": 940},
                service_workers="allow",
                color_scheme="light",
            )
            page.set_default_timeout(12000)
            page.on("pageerror", lambda e: print("ERROR", e))
            page.on("console", lambda m: print(m.text) if m.type == "error" else None)
            page.route(
                "**/api/start*",
                lambda r: r.fulfill(
                    json={"token": "test", "model": "models/test", "seconds": 60}
                ),
            )
            page.route("**/api/finish", lambda r: r.fulfill(json={}))
            connections = []
            packets = []

            def connect(ws):
                connections.append(ws)

                def handle(msg):
                    if '"setup"' in msg:
                        ws.send('{"setupComplete":{}}')
                    if '"audio"' in msg and not packets:
                        packets.append(msg)
                        ws.send(
                            '{"serverContent":{"inputTranscription":{"text":"Hello"},"outputTranscription":{"text":"Hi!"},"modelTurn":{"parts":[{"inlineData":{"mimeType":"audio/pcm","data":"AAAAAA=="}}]}}}'
                        )

                ws.on_message(handle)

            page.route_web_socket("wss://generativelanguage.googleapis.com/**", connect)
            for _ in range(40):
                try:
                    page.goto(url)
                    break
                except Error:
                    time.sleep(0.2)
            page.wait_for_selector("#profile")
            assert page.locator("aside.usage").count() == 0
            assert page.evaluate("document.getAnimations().length > 0")
            page.emulate_media(reduced_motion="reduce")
            page.wait_for_function("document.getAnimations().length === 0")
            page.emulate_media(reduced_motion="no-preference")

            page.click("#theme")
            assert page.locator("html.dark").count() == 1
            page.reload()
            page.wait_for_selector("#profile")
            assert page.locator("html.dark").count() == 1

            page.set_viewport_size({"width": 360, "height": 800})
            for _ in range(2):
                assert page.locator(".tagline").is_visible()
                assert page.evaluate("document.querySelector('#theme').offsetTop < 50")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                page.click("#theme")
            page.click("#theme")
            assert page.locator("html.dark").count() == 0
            # A manual light choice must survive a dark OS and a reload.
            page.emulate_media(color_scheme="dark")
            page.reload()
            page.wait_for_selector("#systemTheme")
            scheme = "getComputedStyle(document.documentElement).colorScheme"
            assert set(page.evaluate(scheme).split()) == {"only", "light"}
            assert page.evaluate("getComputedStyle(document.body).backgroundColor") == (
                "rgb(250, 248, 255)"
            )
            page.click("#systemTheme")
            page.wait_for_selector("html.dark")
            assert page.evaluate("localStorage.getItem('theme')") is None
            page.emulate_media(color_scheme="light")
            page.wait_for_selector("html:not(.dark)")
            assert page.is_hidden("#systemTheme")
            page.set_viewport_size({"width": 1280, "height": 940})
            page.fill("[name=name]", "Tester")
            for voice in ["Puck", "Puck", "Aoede", "Charon", "Kore"]:
                page.select_option('[name="voice"]', voice)
                page.click("#preview")
                page.get_by_text(f"Amostra de {voice} concluída.").wait_for()
            assert not connections
            assert not packets
            page.click("#profile .primary")
            page.wait_for_selector("nav")
            page.evaluate("navigator.serviceWorker.ready.then(() => true)")
            assert page.evaluate("""async () => {
                const urls=['/','/static/app.js','/static/backup.js','/static/voices/Kore.mp3']
                const cached=await Promise.all(urls.map(url=>caches.match(url)))
                return cached.every(response=>response?.ok)
            }""")
            page.click('[data-page="practice"]')
            assert page.locator(".choice").count() == 3
            page.locator(".choice", has_text="promoção").click()
            assert "emprego" in page.inner_text(".choice.right")
            assert "promoção" in page.inner_text(".choice.wrong")
            page.click('[data-page="home"]')
            page.click('[data-mode="Aula guiada"]')
            page.click("#terms [value=cancel]")
            assert not connections
            page.click('[data-mode="Aula guiada"]')
            page.click("#terms [value=accept]")
            page.wait_for_selector("#log p")
            assert packets and "Hi!" in page.inner_text("#log")
            page.click("#mic")
            assert "Ativar" in page.inner_text("#mic")
            page.click("#end")
            page.wait_for_selector("#history")
            page.set_viewport_size({"width": 360, "height": 800})
            page.click("[data-page=modes]")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.evaluate("caches.match('/api/data').then(r=>!r)")
            page.click('[data-page="interview"]')
            page.fill("#interviewForm input", "Dev Python")
            page.select_option("#interviewForm select", "Técnica")
            page.fill("#interviewForm textarea", "FastAPI")
            packets.clear()
            with page.expect_request("**/api/start") as request:
                page.click("#interviewForm button")
            assert request.value.post_data_json == {
                "mode": "Entrevista",
                "topic": "Dev Python",
                "focus": "Técnica",
                "details": "FastAPI",
            }
            page.wait_for_selector("#log p")
            page.click("#end")
            page.wait_for_selector("#history")
            page.context.set_offline(True)
            page.reload()
            page.wait_for_selector("#notice")
            assert "offline" in page.inner_text("#notice")
            page.click("#preview")
            page.get_by_text("Amostra de Kore concluída.").wait_for()
            b.close()
        finally:
            server.terminate()
            server.wait()


if __name__ == "__main__":
    main()
