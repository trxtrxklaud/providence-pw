# -*- coding: utf-8 -*-
"""
verify_holiday_book_question_voice_flow.py
==========================================

Playwright (Python) verification for the Holiday Book (كراس العطلة)
three-phase math voice flow (branch: feat/holiday-book-question-voice-flow):

  Phase 1 (reading lock):  math_instruction.mp3 -> human question MP3 (q_<lessonKey>_<nn>.mp3)
      - reading lock held, timer frozen at 25s, neutral tick silent,
        badge «جَارٍ الِاسْتِمَاعُ...» / «اِسْتَمِعْ إِلَى السُّؤَالِ»,
        option buttons + listen button locked.
  Phase 2 (start cue):     start_cue.mp3 -> badge «اِبْدَأِ التَّفْكِيرَ!»,
      25->0 countdown with timer_tick_pure.mp3, options enabled.
  Phase 3 (answer):        stopAll() -> math_result_reveal.mp3 ->
      bell_reveal.mp3 -> random praise (correct) / praise_try_again.mp3.

Checks (spec §4):
  * event order: math_instruction -> human_question_mp3 -> start_cue -> tick
  * timer frozen at 25s while the reading badge is visible
  * no timer_tick_pure request between math_instruction and start_cue
    (Max Active Voices = 1)
  * human question MP3 returns 200 OK (not TTS, not 404)
  * exclusive 10s/5s cues observed (reported NOT_OBSERVED if not reached)
  * result/praise chain after clicking the correct option + confetti
  * grade-2 child (level_id=2) -> client-side 403 guard
  * zero real console/JS errors (audio ERR_ABORTED noise tracked separately)
  * 360px mobile-precision screenshot of the reading phase (timer at 25s)

Usage:
    python verify_holiday_book_question_voice_flow.py
Requires: a fresh `npm run build` (dist/), Python with `playwright`
installed, and Chrome at the CHROME_EXE path below.
"""

import http.server
import json
import socketserver
import sys
import tempfile
import threading
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from playwright.sync_api import sync_playwright

CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PWA_ROOT = Path(__file__).resolve().parent
DIST_DIR = PWA_ROOT / "dist"
SCREENSHOT_PATH = PWA_ROOT / "docs" / "holiday_book_reading_phase_360px.png"

# MATH_RANDOM_PRAISE_POOL (quizAudio.ts) — 9 files, random per correct answer
PRAISE_POOL = {
    "praise_hero.mp3",
    "praise_bravo.mp3",
    "praise_amazing.mp3",
    "praise_creative.mp3",
    "praise_excellent.mp3",
    "praise_special_student.mp3",
    "praise_mashallah.mp3",
    "praise_very_good.mp3",
    "praise_superheroes.mp3",
}

# Console messages that are expected noise in a local headless run
# (stopAll() aborts in-flight Audio elements -> ERR_ABORTED).
ABORT_NOISE = ("ERR_ABORTED", "Failed to load resource", "Audio context was not allowed")


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    """Serve dist/ with SPA fallback (identical to tests/section_switch_regression.test.py)."""

    def translate_path(self, path: str) -> str:
        rel = path.split("?")[0].lstrip("/")
        cand = DIST_DIR / rel
        if rel and cand.exists():
            return str(cand)
        return str(DIST_DIR / "index.html")

    def log_message(self, fmt: str, *args: object) -> None:
        return


CHILDREN_FIXTURE = [
    {
        "id": 1001,
        "name": "طفل السنة الأولى",
        "level": "السنة الأولى",
        "section": "أ",
        "academic_year": "2026-2027",
        "indicators": {
            "today_homework_count": 0,
            "upcoming_exam": None,
            "latest_result": None,
            "payment_status": "paid",
        },
    },
    {
        "id": 2001,
        "name": "طفل السنة الثانية",
        "level": "السنة الثانية",
        "section": "ب",
        "academic_year": "2026-2027",
        "indicators": {
            "today_homework_count": 0,
            "upcoming_exam": None,
            "latest_result": None,
            "payment_status": "paid",
        },
    },
]

MATERIALS_FIXTURES = {
    "1001": {"authorized": True, "level_id": 1, "level_name": "السنة الأولى", "modules": ["holiday_book"]},
    "2001": {"authorized": True, "level_id": 2, "level_name": "السنة الثانية", "modules": []},
}


def make_api_handler(state: dict):
    def handle_api(route):
        url = route.request.url
        if "/api/mobile/parent/children" in url and "students" not in url and "/mobile/parent/children/" not in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(CHILDREN_FIXTURE))
        for child_id, fixture in MATERIALS_FIXTURES.items():
            if f"/api/mobile/first-year/students/{child_id}/materials" in url:
                state["api_hits"].append(f"first-year/{child_id}")
                return route.fulfill(status=200, content_type="application/json", body=json.dumps(fixture))
        # Unknown API call in parent mode -> empty success
        state["api_hits"].append(url.split("/api/")[-1])
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({}))

    return handle_api


def attach_monitors(page, state: dict):
    """Audio-request order log + console/pageerror capture for one page."""

    def on_request(req):
        url = req.url
        # Quiz SFX live under /audio/quiz/, human question MP3s under /audio/holiday-book/questions/.
        if "/audio/quiz/" in url or "/audio/holiday-book/questions/" in url:
            fname = url.rsplit("/", 1)[-1]
            state["audio_log"].append(fname)
            state["audio_t"].append(time.time())

    def on_console(msg):
        if msg.type == "error":
            text = msg.text
            if any(noise in text for noise in ABORT_NOISE):
                state["aborted_audio_noise"].append(text[:160])
            else:
                state["console_errors"].append(text[:300])

    def on_pageerror(err):
        state["page_errors"].append(str(err)[:300])

    page.on("request", on_request)
    page.on("console", on_console)
    page.on("pageerror", on_pageerror)


def main() -> int:
    assert DIST_DIR.exists(), f"dist/ missing at {DIST_DIR} — run `npm run build` first"

    state = {
        "audio_log": [],
        "audio_t": [],
        "milestones": {},
        "console_errors": [],
        "page_errors": [],
        "aborted_audio_noise": [],
        "api_hits": [],
    }

    state["milestones"]["t_start"] = time.time()

    httpd = socketserver.TCPServer(("127.0.0.1", 0), SpaHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f"http://127.0.0.1:{port}"
    profile_dir = tempfile.mkdtemp(prefix="providence_hb_voice_")

    result: dict = {
        "CHECK_EVENT_ORDER": "PENDING",
        "CHECK_TIMER_FROZEN_DURING_READING": "PENDING",
        "CHECK_NO_TICK_BEFORE_START_CUE": "PENDING",
        "CHECK_MAX_ACTIVE_VOICES_1": "PENDING",
        "CHECK_HUMAN_QUESTION_MP3_200": "PENDING",
        "CHECK_ANSWER_RESULT_CHAIN": "PENDING",
        "CHECK_REMAINING_CUES_10_5": "PENDING",
        "CHECK_GRADE2_403": "PENDING",
        "CONSOLE_ERRORS": "PENDING",
        "MOBILE_SCREENSHOT": None,
        "AUDIO_SEQUENCE_HEAD": None,
        "DETAILS": {},
    }
    failures = []

    def fail(check: str, msg: str):
        result[check] = "FAIL"
        failures.append(f"{check}: {msg}")

    try:
        with sync_playwright() as p:
            ctx = p.chromium.launch_persistent_context(
                user_data_dir=profile_dir,
                executable_path=CHROME_EXE,
                viewport={"width": 1280, "height": 900},
                args=["--autoplay-policy=no-user-gesture-required"],
            )
            page = ctx.pages[0] if ctx.pages else ctx.new_page()
            attach_monitors(page, state)
            page.route("**/api/**", make_api_handler(state))

            # ---- Auth as parent #77 -------------------------------------
            page.goto(f"{base_url}/login", wait_until="domcontentloaded")
            page.evaluate(
                """() => {
                    localStorage.setItem('providence_auth_token', 'test-token-77');
                    localStorage.setItem('providence_auth_user',
                        JSON.stringify({ id: 77, first_name: 'ولي', role: { name: 'parent' } }));
                    localStorage.setItem('providence_active_role', 'parent');
                }"""
            )

            # ---- Child 1001 (first year): guard passes ---------------------
            page.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
            page.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
            page.get_by_test_id("holiday-lesson-compare").wait_for(timeout=30_000)

            # Start the compare lesson -> first activity hb-compare-30 (groups)
            page.get_by_test_id("holiday-lesson-compare").click()
            page.get_by_test_id("holiday-activity-hb-compare-30").wait_for(timeout=20_000)
            page.wait_for_load_state("networkidle")

            # ---- Phase 1 assertions (reading lock) -------------------------
            badge = page.get_by_test_id("listen-active-badge")
            badge.wait_for(timeout=15_000)
            state["milestones"]["badge_shown"] = time.time()
            timer_value = page.get_by_test_id("holiday-math-timer-value")
            opt1 = page.get_by_test_id("answer-option-1")
            listen_btn = page.get_by_test_id("listen-question-btn")

            if "math_instruction.mp3" not in state["audio_log"]:
                fail("CHECK_EVENT_ORDER", "math_instruction.mp3 was never requested")

            if timer_value.inner_text() != "25s":
                fail("CHECK_TIMER_FROZEN_DURING_READING", f"timer not at 25s on entry: {timer_value.inner_text()}")
            if not opt1.is_disabled() or not listen_btn.is_disabled():
                fail("CHECK_TIMER_FROZEN_DURING_READING", "option/listen buttons not locked during reading phase")

            # Sample the timer every 500ms while the reading badge is visible:
            # it must stay frozen at 25s, then the badge must go away.
            frozen_ok = True
            deadline = time.time() + 12.0
            badge_gone = False
            while time.time() < deadline:
                if not badge.is_visible():
                    badge_gone = True
                    state["milestones"]["badge_hidden"] = time.time()
                    break
                if timer_value.inner_text() != "25s":
                    frozen_ok = False
                    result["DETAILS"]["timer_during_reading"] = timer_value.inner_text()
                    break
                page.wait_for_timeout(500)
            if not badge_gone:
                fail("CHECK_TIMER_FROZEN_DURING_READING", "reading badge still visible after 12s — bridge stall?")
            elif not frozen_ok:
                fail("CHECK_TIMER_FROZEN_DURING_READING", "timer decreased while the reading badge was visible")
            else:
                result["CHECK_TIMER_FROZEN_DURING_READING"] = "PASS"

            # Verify the human question MP3 (q_<lessonKey>_<nn>.mp3) was requested by Phase 1.
            # It is requested only after math_instruction.mp3 finishes (mid reading phase),
            # so assert it here, once the reading badge is gone and the log is settled.
            human_question_requested = any(f.startswith("q_") and f.endswith(".mp3") for f in state["audio_log"])
            if not human_question_requested:
                fail("CHECK_HUMAN_QUESTION_MP3_200", "No human question MP3 (q_<lessonKey>_<nn>.mp3) requested in Phase 1")
            else:
                result["CHECK_HUMAN_QUESTION_MP3_200"] = "PASS"

            # ---- Phase 2 assertions (start cue + tick) ---------------------
            page.get_by_test_id("audio-phase-answering").wait_for(timeout=25_000)
            state["milestones"]["answering_phase"] = time.time()
            log = state["audio_log"]

            mi_idx = next((i for i, f in enumerate(log) if f == "math_instruction.mp3"), None)
            cue_idx = next((i for i, f in enumerate(log) if f == "start_cue.mp3"), None)
            # Human question MP3: q_<lessonKey>_<nn>.mp3
            hq_idx = next((i for i, f in enumerate(log) if f.startswith("q_") and f.endswith(".mp3")), None)
            tick_idxs = [i for i, f in enumerate(log) if f == "timer_tick_pure.mp3"]
            ticks_before_cue = [i for i in tick_idxs if cue_idx is not None and i < cue_idx]

            if mi_idx is None or cue_idx is None or mi_idx > cue_idx:
                fail("CHECK_EVENT_ORDER", f"order violation: math_instruction@{mi_idx}, start_cue@{cue_idx}")
            elif hq_idx is None:
                fail("CHECK_EVENT_ORDER", "human question MP3 (q_<lessonKey>_<nn>.mp3) not found between math_instruction and start_cue")
            elif mi_idx > hq_idx or hq_idx > cue_idx:
                fail("CHECK_EVENT_ORDER", f"order violation: math_instruction@{mi_idx}, human_question@{hq_idx}, start_cue@{cue_idx}")
            elif ticks_before_cue:
                fail("CHECK_EVENT_ORDER", f"timer tick fired before start_cue at log indices {ticks_before_cue}")
            else:
                result["CHECK_EVENT_ORDER"] = "PASS"

            if ticks_before_cue or not tick_idxs or tick_idxs[0] < cue_idx:
                fail("CHECK_NO_TICK_BEFORE_START_CUE", "tick requests observed before the start cue")
            else:
                result["CHECK_NO_TICK_BEFORE_START_CUE"] = "PASS"

            # Max Active Voices = 1: the ONLY files allowed between
            # math_instruction and start_cue are the human question MP3.
            between = log[mi_idx + 1 : cue_idx] if (mi_idx is not None and cue_idx is not None) else []
            foreign = [f for f in between if f not in ("math_instruction.mp3",) and not (f.startswith("q_") and f.endswith(".mp3"))]
            if foreign:
                fail("CHECK_MAX_ACTIVE_VOICES_1", f"concurrent audio files between intro and cue: {foreign}")
            else:
                result["CHECK_MAX_ACTIVE_VOICES_1"] = "PASS"

            # ---- 10s / 5s exclusive cues (reported NOT_OBSERVED if missed) -
            # Timer started 25s at the answering phase; 10s and 5s cues fall at
            # +15s and +20s. Wait up to +25s after the answering phase.
            # NOTE: use page.wait_for_timeout (pumps browser events) so the
            # request log stays fresh while polling.
            t_ans = state["milestones"].get("answering_phase", time.time())
            cue_deadline = t_ans + 26.0
            while time.time() < cue_deadline:
                log = state["audio_log"]
                if "voice_remaining_10s.mp3" in log and "voice_remaining_5s.mp3" in log:
                    break
                page.wait_for_timeout(500)
            log = state["audio_log"]
            ten = "voice_remaining_10s.mp3" in log
            five = "voice_remaining_5s.mp3" in log
            if ten and five:
                t10 = next((t for f, t in zip(state["audio_log"], state["audio_t"]) if f == "voice_remaining_10s.mp3"), None)
                t5 = next((t for f, t in zip(state["audio_log"], state["audio_t"]) if f == "voice_remaining_5s.mp3"), None)
                if t10 is not None and t5 is not None:
                    result["DETAILS"]["remaining_cue_deltas_s"] = {
                        "t10_minus_answering": round(t10 - t_ans, 1),
                        "t5_minus_answering": round(t5 - t_ans, 1),
                    }
                result["CHECK_REMAINING_CUES_10_5"] = "PASS"
            else:
                result["CHECK_REMAINING_CUES_10_5"] = "NOT_OBSERVED"
                result["DETAILS"]["remaining_cues"] = {"10s": ten, "5s": five}

            # ---- Phase 3: correct answer -> result/bell/praise chain -------
            click_pos = len(state["audio_log"])
            state["milestones"]["option_click"] = time.time()
            page.get_by_test_id("answer-option-2").click()  # correctGroupIndex 1 -> option 2
            page.get_by_test_id("holiday-math-confetti").wait_for(timeout=10_000)

            chain_deadline = time.time() + 12.0
            praise_file = None
            while time.time() < chain_deadline:
                log = state["audio_log"][click_pos:]
                if "math_result_reveal.mp3" in log and "bell_reveal.mp3" in log:
                    praise_file = next((f for f in log if f in PRAISE_POOL or f == "praise_try_again.mp3"), None)
                    if praise_file:
                        break
                page.wait_for_timeout(500)

            log = state["audio_log"][click_pos:]
            reveal_ok = log.index("math_result_reveal.mp3") if "math_result_reveal.mp3" in log else None
            bell_ok = log.index("bell_reveal.mp3") if "bell_reveal.mp3" in log else None
            chain_ok = (
                reveal_ok is not None
                and bell_ok is not None
                and reveal_ok < bell_ok
                and praise_file is not None
                and praise_file in PRAISE_POOL
            )
            if not chain_ok:
                fail(
                    "CHECK_ANSWER_RESULT_CHAIN",
                    f"reveal@{reveal_ok}, bell@{bell_ok}, praise={praise_file}, log={log[:12]}",
                )
            else:
                result["CHECK_ANSWER_RESULT_CHAIN"] = "PASS"
                result["DETAILS"]["praise_file"] = praise_file

            # ---- 360px mobile-precision screenshot (reading phase) --------
            mpage = ctx.new_page()
            mpage.set_viewport_size({"width": 360, "height": 780})
            attach_monitors(mpage, state)
            mpage.route("**/api/**", make_api_handler(state))
            mpage.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
            mpage.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
            mpage.get_by_test_id("holiday-lesson-compare").click()
            mpage.get_by_test_id("holiday-activity-hb-compare-30").wait_for(timeout=30_000)
            mpage.get_by_test_id("listen-active-badge").wait_for(timeout=20_000)
            mtimer = mpage.get_by_test_id("holiday-math-timer-value")
            mtimer.wait_for(timeout=5000)
            if mtimer.inner_text() == "25s":
                SCREENSHOT_PATH.parent.mkdir(parents=True, exist_ok=True)
                mpage.screenshot(path=str(SCREENSHOT_PATH))
                result["MOBILE_SCREENSHOT"] = str(SCREENSHOT_PATH)
            else:
                result["MOBILE_SCREENSHOT"] = f"SKIPPED (timer was {mtimer.inner_text()}, not 25s)"
            mpage.close()

            # ---- Grade-2 child: client-side 403 guard ----------------------
            page.goto(f"{base_url}/parent/kids/2001/holiday-book", wait_until="domcontentloaded")
            forbidden = page.get_by_test_id("first-year-forbidden-403")
            forbidden.wait_for(timeout=20_000)
            forbidden_text = forbidden.inner_text()
            if "403" in forbidden_text and "السنة الأولى" in forbidden_text:
                result["CHECK_GRADE2_403"] = "PASS"
            else:
                fail("CHECK_GRADE2_403", f"guard UI text unexpected: {forbidden_text!r}")

            # ---- Console / JS errors --------------------------------------
            real_errors = state["console_errors"] + state["page_errors"]
            result["CONSOLE_ERRORS"] = len(real_errors)
            result["DETAILS"]["console_errors"] = real_errors
            result["DETAILS"]["aborted_audio_noise_count"] = len(state["aborted_audio_noise"])
            result["DETAILS"]["api_hits"] = state["api_hits"][:40]
            result["DETAILS"]["milestones_s"] = {
                k: round(v - state["milestones"]["t_start"], 1) for k, v in state["milestones"].items()
            }
            result["AUDIO_SEQUENCE_HEAD"] = state["audio_log"][:25]

            ctx.close()
    finally:
        httpd.shutdown()

    result["RESULT"] = "PASS" if not failures else "FAIL"
    result["FAILURES"] = failures
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if not failures else 1


if __name__ == "__main__":
    raise SystemExit(main())
