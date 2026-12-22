import http.server
import json
import shutil
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PWA_ROOT = Path(__file__).resolve().parents[1]
DIST_DIR = PWA_ROOT / "dist"
VOICE_WORK_DIR = Path(r"C:\Users\User\voice_work")


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        rel = path.split("?")[0].lstrip("/")
        cand = DIST_DIR / rel
        if rel and cand.exists():
            return str(cand)
        return str(DIST_DIR / "index.html")

    def log_message(self, fmt: str, *args: object) -> None:
        return


def attach_api_routes(page, state: dict, fixtures: dict) -> None:
    sections_data = fixtures["sections_data"]
    rosters = fixtures["rosters"]
    attendance_map = fixtures["attendance_map"]
    results_map = fixtures["results_map"]
    homework_map = fixtures["homework_map"]

    def handle_api(route):
        url = route.request.url
        if "/api/mobile/teacher/sections/1/students" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rosters[1]))
        if "/api/mobile/teacher/sections/2/students" in url:
            if state["hang_sec2_once"]:
                state["held_sec2_routes"].append(route)
                return None
            if state["hold_sec2_route"]:
                state["held_sec2_routes"].append(route)
                return None
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rosters[2]))
        if "/api/mobile/teacher/sections/3/students" in url:
            if state["fail_sec3_roster_once"]:
                state["fail_sec3_roster_once"] = False
                return route.fulfill(
                    status=500,
                    content_type="application/json",
                    body=json.dumps({"message": "Server roster failure"}),
                )
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rosters[3]))
        if "/api/mobile/teacher/sections/4/students" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rosters[4]))
        if "/api/mobile/teacher/sections/5/students" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rosters[5]))

        if "/api/mobile/teacher/sections/1/attendance" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(attendance_map[1]))
        if "/api/mobile/teacher/sections/2/attendance" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(attendance_map[2]))
        if "/api/mobile/teacher/sections/3/attendance" in url:
            if state["fail_sec3_attendance_once"]:
                state["fail_sec3_attendance_once"] = False
                return route.fulfill(
                    status=500,
                    content_type="application/json",
                    body=json.dumps({"message": "Server attendance failure"}),
                )
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(attendance_map[3]))

        if "/api/mobile/teacher/sections/1/results" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(results_map[1]))
        if "/api/mobile/teacher/sections/3/results" in url:
            if state["fail_sec3_grades_once"]:
                state["fail_sec3_grades_once"] = False
                return route.fulfill(
                    status=500,
                    content_type="application/json",
                    body=json.dumps({"message": "Server grades failure"}),
                )
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(results_map[3]))
        if "/api/mobile/teacher/sections/" in url and "/results" in url:
            return route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps(
                    {
                        "success": True,
                        "section_id": 2,
                        "subject": "الرياضيات",
                        "term": "t1",
                        "max_score": 20,
                        "assigned_subjects": ["الرياضيات"],
                        "data": [],
                    }
                ),
            )

        if "/api/mobile/teacher/sections/" in url and "/captures" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"captures": []}))
        if "/api/mobile/teacher/homework" in url and route.request.method == "GET":
            sid = 3 if "section_id=3" in url else (2 if "section_id=2" in url else 1)
            if sid == 3 and state["fail_sec3_homework_once"]:
                state["fail_sec3_homework_once"] = False
                return route.fulfill(
                    status=500,
                    content_type="application/json",
                    body=json.dumps({"message": "Server hw failure"}),
                )
            return route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({"homework": homework_map.get(sid, [])}),
            )
        if "/api/mobile/teacher/sections" in url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(sections_data))
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({}))

    page.route("**/api/**", handle_api)


def run_suite() -> dict:
    assert DIST_DIR.exists(), f"dist/ missing at {DIST_DIR} — run npm run build first"
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), SpaHandler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{port}"
    profile_dir = tempfile.mkdtemp(prefix="providence_sec_switch_", dir=str(VOICE_WORK_DIR))

    fixtures = {
        "sections_data": [
            {"id": 1, "name": "أ", "level": "السنة الأولى", "students_count": 2},
            {"id": 2, "name": "ب", "level": "السنة الأولى", "students_count": 1},
            {"id": 3, "name": "ج", "level": "السنة الثانية", "students_count": 1},
            {"id": 4, "name": "د", "level": "السنة الثالثة", "students_count": 0},
            {"id": 5, "name": "هـ", "level": "السنة الرابعة", "students_count": 1},
        ],
        "rosters": {
            1: [
                {"enrollment_id": 101, "student_id": 1001, "name": "تلميذ القسم أ الأول", "student_code": "A-01"},
                {"enrollment_id": 102, "student_id": 1002, "name": "تلميذ القسم أ الثاني", "student_code": "A-02"},
            ],
            2: [
                {"enrollment_id": 201, "student_id": 2001, "name": "تلميذ القسم ب الوحيد", "student_code": "B-01"},
            ],
            3: [
                {"enrollment_id": 301, "student_id": 3001, "name": "تلميذ القسم ج الجديد", "student_code": "C-01"},
            ],
            4: [],
            5: [
                {"enrollment_id": 501, "student_id": 5001, "name": "تلميذ القسم هـ", "student_code": "E-01"},
            ],
        },
        "attendance_map": {
            1: {
                "date": "2026-11-16",
                "is_recorded": True,
                "records": {"101": {"id": 11, "status": "absent", "note": "غياب أ"}},
                "total_students": 2,
                "recorded_count": 1,
            },
            2: {
                "date": "2026-11-16",
                "is_recorded": False,
                "records": {},
                "total_students": 1,
                "recorded_count": 0,
            },
            3: {
                "date": "2026-11-16",
                "is_recorded": True,
                "records": {"301": {"id": 31, "status": "late", "note": "تأخر ج"}},
                "total_students": 1,
                "recorded_count": 1,
            },
        },
        "results_map": {
            1: {
                "success": True,
                "section_id": 1,
                "subject": "الرياضيات",
                "term": "t1",
                "max_score": 20,
                "assigned_subjects": ["الرياضيات"],
                "data": [
                    {
                        "id": 501,
                        "enrollment_id": 101,
                        "student_id": 1001,
                        "student_name": "تلميذ القسم أ الأول",
                        "student_code": "A-01",
                        "level": "السنة الأولى",
                        "section_id": 1,
                        "section": "أ",
                        "subject": "الرياضيات",
                        "term": "t1",
                        "score": 17.5,
                        "max_score": 20,
                        "status": "draft",
                        "lock_version": 1,
                        "remarks": None,
                        "return_reason": None,
                        "submitted_at": None,
                        "reviewed_at": None,
                        "published_at": None,
                        "deleted_at": None,
                    }
                ],
            },
            3: {
                "success": True,
                "section_id": 3,
                "subject": "الفرنسية",
                "term": "t1",
                "max_score": 20,
                "assigned_subjects": ["الفرنسية"],
                "data": [
                    {
                        "id": 503,
                        "enrollment_id": 301,
                        "student_id": 3001,
                        "student_name": "تلميذ القسم ج الجديد",
                        "student_code": "C-01",
                        "level": "السنة الثانية",
                        "section_id": 3,
                        "section": "ج",
                        "subject": "الفرنسية",
                        "term": "t1",
                        "score": 14.25,
                        "max_score": 20,
                        "status": "draft",
                        "lock_version": 1,
                        "remarks": None,
                        "return_reason": None,
                        "submitted_at": None,
                        "reviewed_at": None,
                        "published_at": None,
                        "deleted_at": None,
                    }
                ],
            },
        },
        "homework_map": {
            1: [{"id": 701, "title": "واجب القسم أ", "description": "تمارين أ"}],
            2: [],
            3: [{"id": 703, "title": "واجب القسم ج", "description": "تمارين ج"}],
        },
    }

    flags = {
        "hold_sec2_route": False,
        "hang_sec2_once": False,
        "held_sec2_routes": [],
        "fail_sec3_roster_once": False,
        "fail_sec3_attendance_once": False,
        "fail_sec3_grades_once": False,
        "fail_sec3_homework_once": False,
        "canceled_requests": [],
        "page_errors": [],
        "scenarios": [],
    }

    try:
        with sync_playwright() as p:
            ctx = p.chromium.launch_persistent_context(
                user_data_dir=profile_dir,
                executable_path=CHROME_EXE,
                viewport={"width": 1280, "height": 900},
            )
            page = ctx.pages[0] if ctx.pages else ctx.new_page()
            page.on("pageerror", lambda err: flags["page_errors"].append(str(err)))

            def on_req_failed(req):
                if req.failure and "ERR_ABORTED" in str(req.failure):
                    flags["canceled_requests"].append(req.url)

            page.on("requestfailed", on_req_failed)
            attach_api_routes(page, flags, fixtures)

            # Authenticate teacher #64
            page.goto(f"{base_url}/login", wait_until="domcontentloaded")
            page.evaluate(
                """() => {
                    localStorage.setItem('providence_auth_token', 'test-token-64');
                    localStorage.setItem('providence_auth_user', JSON.stringify({ id: 64, first_name: 'نادية', role: { name: 'teacher' } }));
                    localStorage.setItem('providence_active_role', 'teacher');
                }"""
            )
            page.goto(f"{base_url}/teacher/dashboard", wait_until="domcontentloaded")
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=12000)

            # 1) Normal switch Section 1 -> Section 3 -> Section 1
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            assert not page.locator("text=جاري تحميل قائمة تلاميذ القسم...").is_visible()
            assert not page.locator("text=تلميذ القسم أ الأول").is_visible()
            assert page.locator("text=مسجل مسبقاً في المنظومة").is_visible()
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            assert not page.locator("text=تلميذ القسم ج الجديد").is_visible()
            flags["scenarios"].append("normal_switch_no_leak")

            # 2) Section with 0 students (القسم د) -> clean EmptyState, zero stuck loading
            page.locator("button:has-text('القسم (د)')").click()
            page.wait_for_selector("text=لا يوجد تلاميذ مسجلون في هذا القسم", timeout=8000)
            assert not page.locator("text=جاري تحميل قائمة تلاميذ القسم...").is_visible()
            assert not page.locator("text=جلب السجل...").is_visible()
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            flags["scenarios"].append("empty_section_zero_students")

            # 3) Rapid repeated switching under slow network + AbortController cancellation + no cross-section overwrite
            flags["hold_sec2_route"] = True
            flags["canceled_requests"].clear()
            page.locator("button:has-text('القسم (ب)')").click()
            page.wait_for_timeout(60)
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_timeout(40)
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_timeout(40)
            page.locator("button:has-text('القسم (ب)')").click()
            page.wait_for_timeout(80)
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            assert any("/sections/2/students" in u for u in flags["canceled_requests"]), (
                f"Expected Sec 2 AbortController cancellation during rapid switching, got: {flags['canceled_requests']}"
            )
            for held_route in flags["held_sec2_routes"]:
                try:
                    held_route.fulfill(status=200, content_type="application/json", body=json.dumps(fixtures["rosters"][2]))
                except Exception:
                    pass
            flags["held_sec2_routes"].clear()
            flags["hold_sec2_route"] = False
            page.wait_for_timeout(200)
            assert not page.locator("text=تلميذ القسم ب الوحيد").is_visible()
            assert not page.locator("text=تلميذ القسم أ الأول").is_visible()
            assert not page.locator("text=جاري تحميل قائمة تلاميذ القسم...").is_visible()
            flags["scenarios"].append("rapid_repeated_switch_slow_network")

            # 4) Hanging request timeout (SECTION_REQUEST_TIMEOUT_MS = 10s) -> explicit timeout UI + Retry recovery
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            flags["hang_sec2_once"] = True
            page.locator("button:has-text('القسم (ب)')").click()
            page.wait_for_selector("text=انتهت مهلة تحميل قائمة التلاميذ", timeout=15000)
            assert not page.locator("text=جاري تحميل قائمة تلاميذ القسم...").is_visible()
            flags["hang_sec2_once"] = False
            flags["held_sec2_routes"].clear()
            page.locator("button:has-text('إعادة المحاولة')").click()
            page.wait_for_selector("text=تلميذ القسم ب الوحيد", timeout=8000)
            flags["scenarios"].append("timeout_terminates_loading_with_retry")

            # 5) Roster error, Attendance load error -> Retry recovery, Grades/Homework errors + no cross-section cache leak
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            flags["fail_sec3_roster_once"] = True
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تعذر جلب قائمة تلاميذ هذا القسم", timeout=8000)
            assert not page.locator("text=تلميذ القسم أ الأول").is_visible()
            page.locator("button:has-text('إعادة المحاولة')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)

            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            flags["fail_sec3_attendance_once"] = True
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=Server attendance failure", timeout=8000)
            assert page.locator("text=تلميذ القسم ج الجديد").is_visible()
            assert not page.locator("text=جلب السجل...").is_visible()
            page.locator("button:has-text('إعادة المحاولة')").first.click()
            page.wait_for_selector("text=مسجل مسبقاً في المنظومة", timeout=8000)
            flags["scenarios"].append("attendance_failure_retry_recovery")

            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            page.locator("button:has-text('رصد الأعداد')").first.click()
            page.wait_for_selector("input[value='17.5']", timeout=8000)
            flags["fail_sec3_grades_once"] = True
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تعذر تحميل أعداد هذا القسم", timeout=8000)
            assert page.locator("input[value='17.5']").count() == 0
            page.locator("button:has-text('إعادة المحاولة')").click()
            page.wait_for_selector("input[value='14.25']", timeout=8000)

            # Switch back to Sec 1 Grades and verify fresh Sec 1 score (no cached Sec 3 score leak)
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("input[value='17.5']", timeout=8000)
            assert page.locator("input[value='14.25']").count() == 0

            flags["fail_sec3_homework_once"] = True
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            page.locator("button:has-text('الواجبات والتنبيهات')").first.click()
            page.wait_for_selector("text=Server hw failure", timeout=8000)
            page.locator("button:has-text('إعادة المحاولة')").click()
            page.wait_for_selector("text=واجب القسم ج", timeout=8000)
            flags["scenarios"].append("no_stale_cache_leak_across_sections")

            # 6) Unsaved data protection (Attendance, Grades, Homework) before section switch
            # 6a) Homework unsaved text
            page.fill("input[placeholder*='واجب الرياضيات']", "واجب مؤقت لم يُحفظ")
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            assert page.locator("text=نص واجب أو تنبيه لم يُرسل أو يُحفظ بعد").is_visible()
            page.locator("[data-testid='unsaved-switch-stay-btn']").click()
            assert page.locator("[data-testid='unsaved-section-switch-modal']").count() == 0
            assert page.locator("input[placeholder*='واجب الرياضيات']").input_value() == "واجب مؤقت لم يُحفظ"
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            page.locator("[data-testid='unsaved-switch-confirm-btn']").click()
            page.wait_for_selector("text=واجب القسم أ", timeout=8000)

            # 6b) Grades unsaved score edit
            page.locator("button:has-text('رصد الأعداد')").first.click()
            page.wait_for_selector("input[value='17.5']", timeout=8000)
            score_input = page.locator("input[type='number']").first
            score_input.fill("19")
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            assert page.locator("text=أعداد مدخلة لم تُحفظ في المنظومة بعد").is_visible()
            page.locator("[data-testid='unsaved-switch-stay-btn']").click()
            assert page.locator("input[type='number']").first.input_value() == "19"
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            page.locator("[data-testid='unsaved-switch-confirm-btn']").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)

            # 6c) Attendance unsaved edit
            page.locator("button:has-text('المناداة والحضور')").first.click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            att_note_input = page.locator("input[placeholder*='ملاحظة أو تبرير']").first
            att_note_input.fill("ملاحظة حضور غير محفوظة")
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            assert page.locator("text=تعديلات الحضور والغياب غير المحفوظة").is_visible()
            page.locator("[data-testid='unsaved-switch-stay-btn']").click()
            assert page.locator("input[placeholder*='ملاحظة أو تبرير']").first.input_value() == "ملاحظة حضور غير محفوظة"
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("[data-testid='unsaved-section-switch-modal']", timeout=5000)
            page.locator("[data-testid='unsaved-switch-confirm-btn']").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            flags["scenarios"].append("unsaved_switch_warning_attendance_grades_homework")

            # Ensure Sec 1 & Sec 3 attendance snapshots are freshly saved while online,
            # leaving Sec 5 (القسم هـ) NEVER opened online.
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)

            # 7) Offline scenarios: uncached section + cached switch + queue preservation across browser close/reopen
            ctx.set_offline(True)
            page.evaluate("window.dispatchEvent(new Event('offline'))")

            # 7a) Switch offline to NEVER-opened Section 5 -> explicit missing-snapshot error, zero leak, no stuck loading
            page.locator("button:has-text('القسم (هـ)')").click()
            page.wait_for_selector("text=لا توجد نسخة محفوظة لهذا القسم أوفلاين", timeout=8000)
            assert not page.locator("text=جاري تحميل قائمة تلاميذ القسم...").is_visible()
            assert not page.locator("text=تلميذ القسم أ الأول").is_visible()
            flags["scenarios"].append("offline_uncached_section_explicit_message")

            # 7b) Switch offline to cached Section 3 & queue attendance offline
            page.locator("button:has-text('القسم (ج)')").click()
            page.wait_for_selector("text=تلميذ القسم ج الجديد", timeout=8000)
            page.wait_for_selector("[data-testid='teacher-save-attendance-btn']", timeout=5000)
            page.locator("[data-testid='teacher-save-attendance-btn']").click()
            page.wait_for_selector("[data-testid='attendance-sync-status-badge']", timeout=5000)

            # Switch cleanly offline to cached Section 1 -> no warning modal, queue homework offline
            page.locator("button:has-text('القسم (أ)')").click()
            page.wait_for_selector("text=تلميذ القسم أ الأول", timeout=8000)
            assert page.locator("[data-testid='unsaved-section-switch-modal']").count() == 0
            assert page.locator("[data-testid='attendance-sync-status-badge']").count() == 0
            page.locator("button:has-text('الواجبات والتنبيهات')").first.click()
            page.fill("input[placeholder*='واجب الرياضيات']", "واجب أوفلاين أ")
            page.fill("textarea", "تفاصيل أوفلاين")
            page.locator("[data-testid='teacher-save-homework-btn']").click()
            page.wait_for_selector("[data-testid='queued-homework-item-pending']", timeout=5000)

            assert len(flags["page_errors"]) == 0, f"Unexpected JS page errors: {flags['page_errors']}"
            ctx.close()

            # 7c) Full app close & reopen -> IndexedDB offline queue & section/teacher attribution must persist
            ctx2 = p.chromium.launch_persistent_context(
                user_data_dir=profile_dir,
                executable_path=CHROME_EXE,
                viewport={"width": 1280, "height": 900},
            )
            page2 = ctx2.pages[0] if ctx2.pages else ctx2.new_page()
            attach_api_routes(page2, flags, fixtures)
            page2.goto(f"{base_url}/teacher/dashboard", wait_until="domcontentloaded")
            page2.wait_for_selector("text=تلميذ القسم أ الأول", timeout=12000)
            ctx2.set_offline(True)
            page2.evaluate("window.dispatchEvent(new Event('offline'))")

            idb_ops = page2.evaluate(
                """() => new Promise((resolve, reject) => {
                    const req = indexedDB.open('providence_pwa_sync_queue_v1', 1);
                    req.onerror = () => reject(req.error);
                    req.onsuccess = () => {
                        const db = req.result;
                        const tx = db.transaction('operations', 'readonly');
                        const getAll = tx.objectStore('operations').getAll();
                        getAll.onsuccess = () => resolve(getAll.result);
                    };
                })"""
            )

            assert len(idb_ops) == 2, f"Expected 2 queued ops after reopen, got {len(idb_ops)}: {idb_ops}"
            attr_map = {op["operationType"]: {"sectionId": op["sectionId"], "userId": op["userId"]} for op in idb_ops}
            assert attr_map == {
                "attendance": {"sectionId": 3, "userId": "64"},
                "homework_create": {"sectionId": 1, "userId": "64"},
            }, f"Unexpected offline queue attribution after reopen: {attr_map}"
            flags["scenarios"].append("offline_queue_persisted_after_reopen")
            ctx2.close()

            return {
                "passed": True,
                "scenarios": flags["scenarios"],
                "canceled_sec2_requests": [u for u in flags["canceled_requests"] if "/sections/2/" in u],
                "offline_ops_after_reopen": attr_map,
                "page_errors": flags["page_errors"],
            }
    finally:
        shutil.rmtree(profile_dir, ignore_errors=True)
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    print(json.dumps(run_suite(), ensure_ascii=False, indent=2))
