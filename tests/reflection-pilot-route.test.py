import http.server
import hashlib
import json
import os
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
DIST_DIR = Path(__file__).resolve().parents[1] / "dist"
VOICE_WORK_DIR = Path(r"C:\Users\User\voice_work")
EXPECT_ENABLED = os.environ.get("PROVIDENCE_EXPECT_REFLECTION_PILOT") == "true"


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, request_path: str) -> str:
        rel = request_path.split("?", 1)[0].lstrip("/")
        candidate = DIST_DIR / rel
        return str(candidate if rel and candidate.exists() else DIST_DIR / "index.html")

    def log_message(self, fmt: str, *args: object) -> None:
        return


def main() -> int:
    if not DIST_DIR.is_dir():
        raise RuntimeError(f"dist/ missing at {DIST_DIR}; build with the intended feature flag first")

    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), SpaHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f"http://127.0.0.1:{httpd.server_address[1]}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=CHROME_EXE, headless=True)
            context = browser.new_context(
                service_workers="block",
                viewport={"width": 390, "height": 844},
                device_scale_factor=1,
            )
            page = context.new_page()
            external_requests: list[str] = []
            origin = urlparse(base_url).netloc
            page.on(
                "request",
                lambda request: external_requests.append(request.url)
                if urlparse(request.url).netloc not in (origin, "")
                else None,
            )
            page.goto(f"{base_url}/jeux-reflexion", wait_until="networkidle")
            page.wait_for_function(
                "Array.from(document.styleSheets).some(sheet => sheet.href && sheet.cssRules.length > 0)"
            )

            pilot = page.get_by_test_id("kids-reflection-pilot")
            if EXPECT_ENABLED:
                pilot.wait_for(state="visible", timeout=15_000)
                if page.locator("main").get_attribute("dir") != "rtl":
                    raise AssertionError("enabled pilot did not start in Arabic RTL")
                if document_has_horizontal_overflow(page):
                    raise AssertionError("pilot has horizontal overflow at 390x844")

                captures = []
                game_indices = {
                    "sequence": 0,
                    "mental": 5,
                    "ordering": 10,
                }
                for game_type, game_index in game_indices.items():
                    page.locator("main section button").nth(game_index).click()
                    page.get_by_text("السُّؤَالُ 1 مِنْ 5", exact=False).wait_for(state="visible")
                    page.evaluate("document.fonts.ready")
                    if document_has_horizontal_overflow(page):
                        raise AssertionError(f"{game_type} has horizontal overflow at 390x844")
                    if game_type == "ordering":
                        option_text = " ".join(page.locator("main button").all_text_contents())
                        if " > " not in option_text:
                            raise AssertionError("descending ordering options did not render the > comparison symbol")
                        if page.locator('main button span[dir="ltr"]').count() != 4:
                            raise AssertionError("Arabic ordering comparisons are not isolated in LTR spans")

                    screenshot_path = VOICE_WORK_DIR / f"reflection-{game_type}-ar-rtl-390x844.png"
                    page.mouse.move(0, 0)
                    page.evaluate("document.activeElement instanceof HTMLElement && document.activeElement.blur()")
                    page.screenshot(path=str(screenshot_path), full_page=False, animations="disabled")
                    captures.append({
                        "type": game_type,
                        "path": str(screenshot_path),
                        "width": page.viewport_size["width"],
                        "height": page.viewport_size["height"],
                        "bytes": screenshot_path.stat().st_size,
                        "sha256": hashlib.sha256(screenshot_path.read_bytes()).hexdigest(),
                    })
                    if game_type == "ordering":
                        page.locator('main button span[dir="ltr"]').first.click()
                        page.get_by_role("button", name="السُّؤَالُ التَّالِي", exact=True).click()
                        page.get_by_text("السُّؤَالُ 2 مِنْ 5", exact=False).wait_for(state="visible")
                        comparisons = page.locator('main button span[dir="ltr"]')
                        if comparisons.count() != 4 or any(" < " not in text for text in comparisons.all_text_contents()):
                            raise AssertionError("ascending ordering comparisons did not render as LTR with < symbols")
                    page.get_by_role("button", name="عُدْ إِلَى الأَلْعَابِ").click()

                page.locator("main section button").nth(10).click()
                page.get_by_role("button", name="Afficher en français").click()
                page.get_by_text("Question 1 sur 5", exact=False).wait_for(state="visible")
                if page.locator("main").get_attribute("dir") != "ltr":
                    raise AssertionError("French pilot did not switch to LTR")
                if document_has_horizontal_overflow(page):
                    raise AssertionError("French pilot has horizontal overflow at 390x844")
                french_path = VOICE_WORK_DIR / "reflection-ordering-fr-ltr-390x844.png"
                page.mouse.move(0, 0)
                page.evaluate("document.activeElement instanceof HTMLElement && document.activeElement.blur()")
                page.screenshot(path=str(french_path), full_page=False, animations="disabled")
                captures.append({
                    "type": "ordering-fr",
                    "path": str(french_path),
                    "width": page.viewport_size["width"],
                    "height": page.viewport_size["height"],
                    "bytes": french_path.stat().st_size,
                    "sha256": hashlib.sha256(french_path.read_bytes()).hexdigest(),
                })
                if external_requests:
                    raise AssertionError(f"pilot made external requests: {external_requests}")

                offline_context = browser.new_context(
                    service_workers="allow",
                    viewport={"width": 390, "height": 844},
                    device_scale_factor=1,
                )
                offline_page = offline_context.new_page()
                offline_external_requests: list[str] = []
                offline_page.on(
                    "request",
                    lambda request: offline_external_requests.append(request.url)
                    if urlparse(request.url).netloc not in (origin, "")
                    else None,
                )
                offline_page.goto(f"{base_url}/jeux-reflexion", wait_until="domcontentloaded")
                offline_page.get_by_test_id("kids-reflection-pilot").wait_for(state="visible", timeout=15_000)
                offline_page.evaluate("navigator.serviceWorker.ready.then(() => true)")
                offline_page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=15_000)
                offline_context.set_offline(True)
                offline_page.reload(wait_until="domcontentloaded", timeout=15_000)
                offline_page.get_by_test_id("kids-reflection-pilot").wait_for(state="visible", timeout=15_000)
                offline_page.locator("main section button").first.click()
                offline_page.get_by_text("السُّؤَالُ 1 مِنْ 5", exact=False).wait_for(state="visible")
                if offline_external_requests:
                    raise AssertionError(f"offline pilot made external requests: {offline_external_requests}")
                offline_context.close()
                outcome = {
                    "proof": "enabled build opens the pilot directly; sequence, mental and ordering work in Arabic RTL; ordering switches to French LTR; cached pilot reloads and opens a game offline; no horizontal overflow or external request",
                    "captures": captures,
                    "externalRequests": external_requests,
                    "offlineReload": True,
                    "offlineExternalRequests": offline_external_requests,
                }
            else:
                page.wait_for_function("window.location.pathname === '/login'", timeout=15_000)
                if pilot.count() != 0:
                    raise AssertionError("disabled build rendered the reflection pilot without authentication")
                outcome = "default build redirects direct unauthenticated access to login"

            context.close()
            browser.close()
    finally:
        httpd.shutdown()

    print(json.dumps({"expectedEnabled": EXPECT_ENABLED, "result": "PASS", "proof": outcome}, ensure_ascii=False, indent=2))
    return 0


def document_has_horizontal_overflow(page) -> bool:
    return page.evaluate("document.documentElement.scrollWidth > window.innerWidth")


if __name__ == "__main__":
    raise SystemExit(main())
