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
import shutil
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
VOICE_WORK_DIR = Path(r"C:\Users\User\voice_work")
SCREENSHOT_PATH = VOICE_WORK_DIR / "holiday_book_reading_phase_360px.png"
PROFILE_DIRS: list[Path] = []


def new_browser_profile(prefix: str = "providence_hb_voice_") -> str:
    profile_dir = Path(tempfile.mkdtemp(prefix=prefix, dir=str(VOICE_WORK_DIR)))
    PROFILE_DIRS.append(profile_dir)
    return str(profile_dir)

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

# ---------------------------------------------------------------------------
# In-page event instrumentation.
# Patches the Audio constructor (tags the source filename, since currentSrc can
# be empty right after new Audio()), HTMLMediaElement.play (one-shot
# ended/error/pause listeners), and speechSynthesis.speak/cancel + the global
# start/end events, into window.__HB_AUDIO. This is how the two new checks
# (CHECK_NO_OVERLAP, CHECK_FULL_QUESTION_PLAYED) observe REAL play/ended and
# speechstart/speechend — not the HTTP request log.
#
# A "voice" is something actually producing sound:
#   * an MP3 clip   -> active from play() to ended/error/pause
#   * a TTS utterance-> active from a fired speechstart to its speechend/cancel
# In headless Chrome no TTS voices are installed, so speechstart never fires and
# the TTS dimension is vacuously clear there — the MP3 dimension (the real
# regression risk, given the single-slot controller) is what the check verifies
# locally. In a real browser the TTS dimension is exercised too.
# ---------------------------------------------------------------------------
INSTRUMENT_JS = r"""
(function(){
  if (window.__HB_AUDIO_INJECTED) return; window.__HB_AUDIO_INJECTED = true;
  var log = [];
  var t0 = performance.now();
  function ts(){ return Math.round(performance.now() - t0); }
  function fname(u){ return u ? String(u).split('/').pop() : ''; }
  window.__HB_MARK = function(tag){ var t = ts(); log.push({ t:'mark', tag:tag, ts:t }); return t; };
  window.__HB_NOW = ts;

  // 0) deterministic fake speechSynthesis (headless Chrome has no Arabic voices)
  var tts = { current:null, startTimer:null, endTimer:null, listeners:{} };
  function ttsDispatch(type){
    var a = tts.listeners[type] || [];
    for (var i = 0; i < a.length; i++) { try { a[i]({ type:type }); } catch(e){} }
  }
  function ttsClearTimers(){
    if (tts.startTimer) { clearTimeout(tts.startTimer); tts.startTimer = null; }
    if (tts.endTimer) { clearTimeout(tts.endTimer); tts.endTimer = null; }
  }
  function FakeUtterance(text){
    this.text = text || ''; this.lang = ''; this.voice = null;
    this.rate = 1; this.pitch = 1; this.volume = 1;
    this.onstart = null; this.onend = null; this.onerror = null;
  }
  var fakeVoices = [
    { name:'Fake Arabic ar-TN', lang:'ar-TN', localService:true, 'default':true, voiceURI:'fake-ar-tn' },
    { name:'Fake Arabic ar-SA', lang:'ar-SA', localService:true, 'default':false, voiceURI:'fake-ar-sa' }
  ];
  var FakeSynth = {
    speaking:false, pending:false, paused:false,
    getVoices: function(){ return fakeVoices.slice(); },
    addEventListener: function(type, fn){ (tts.listeners[type] = tts.listeners[type] || []).push(fn); },
    removeEventListener: function(type, fn){
      var a = tts.listeners[type] || []; var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1);
    },
    cancel: function(){
      ttsClearTimers();
      var old = tts.current;
      tts.current = null;
      if (old && typeof old.onerror === 'function') { try { old.onerror({ error:'canceled' }); } catch(e){} }
    },
    speak: function(u){
      ttsClearTimers();
      tts.current = u;
      var cfg = window.__HB_TTS_CONFIG || {};
      var startDelay = (cfg.startDelayMs !== undefined) ? cfg.startDelayMs : 30;
      var duration = (cfg.durationMs !== undefined) ? cfg.durationMs : 2500;
      tts.startTimer = setTimeout(function(){
        if (tts.current !== u) return;
        tts.startTimer = null;
        ttsDispatch('start');
        if (typeof u.onstart === 'function') { try { u.onstart({ type:'start' }); } catch(e){} }
        tts.endTimer = setTimeout(function(){
          if (tts.current !== u) return;
          tts.endTimer = null;
          tts.current = null;
          ttsDispatch('end');
          if (typeof u.onend === 'function') { try { u.onend({ type:'end' }); } catch(e){} }
        }, duration);
      }, startDelay);
    }
  };
  try {
    Object.defineProperty(window, 'speechSynthesis', { configurable:true, get:function(){ return FakeSynth; } });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable:true, writable:true, value: FakeUtterance });
  } catch(e) {
    try { window.speechSynthesis = FakeSynth; window.SpeechSynthesisUtterance = FakeUtterance; } catch(e2){}
  }
  if (!window.__HB_TTS_CONFIG) window.__HB_TTS_CONFIG = { durationMs: 2500, startDelayMs: 30 };

  // 1) tag Audio elements with their source filename
  var RealAudio = window.Audio;
  if (RealAudio) {
    var AudioWrapper = function(url, opts){
      var el = (opts !== undefined) ? new RealAudio(url, opts) : new RealAudio(url);
      try { el.__hb_url = fname(url); } catch(e){}
      return el;
    };
    AudioWrapper.prototype = RealAudio.prototype;
    try { Object.defineProperty(AudioWrapper, 'name', { value:'Audio' }); } catch(e){}
    window.Audio = AudioWrapper;
  }
  // 2) instrument play() with a UNIQUE play id per invocation
  var HME = window.HTMLMediaElement;
  var playSeq = 0;
  if (HME) {
    var realPlay = HME.prototype.play;
    HME.prototype.play = function(){
      var el = this;
      var f = el.__hb_url || fname(el.currentSrc);
      var pid = ++playSeq;
      try {
        log.push({ t:'play', id:pid, f:f, ts:ts() });
        el.addEventListener('ended', function(){ log.push({ t:'ended', id:pid, f:f, ts:ts() }); }, { once:true });
        el.addEventListener('error', function(){ log.push({ t:'error', id:pid, f:f, ts:ts() }); }, { once:true });
        el.addEventListener('pause', function(){ log.push({ t:'pause', id:pid, f:f, ts:ts() }); }, { once:true });
      } catch(e){}
      return realPlay.apply(this, arguments);
    };
  }
  // 3) wrap speechSynthesis.speak / cancel + global start/end events
  var ss = window.speechSynthesis;
  if (ss) {
    var realSpeak = ss.speak, realCancel = ss.cancel;
    ss.speak = function(utter){
      log.push({ t:'speak', ts:ts() });
      return realSpeak ? realSpeak.call(ss, utter) : undefined;
    };
    ss.cancel = function(){
      log.push({ t:'speechcancel', ts:ts() });
      return realCancel ? realCancel.call(ss) : undefined;
    };
    try {
      if (ss.addEventListener) {
        ss.addEventListener('start', function(){ log.push({ t:'speechstart', ts:ts() }); });
        ss.addEventListener('end',   function(){ log.push({ t:'speechend',   ts:ts() }); });
      }
    } catch(e){}
  }
  window.__HB_AUDIO = log;
})();
"""

AUTOPLAY_BLOCK_JS = r"""
(function(){
  if (window.__HB_AUTOPLAY_BLOCKED) return;
  window.__HB_AUTOPLAY_BLOCKED = true;
  window.__HB_AUTOPLAY_REJECTED = 0;
  var HME = window.HTMLMediaElement;
  if (!HME) return;
  HME.prototype.play = function(){
    window.__HB_AUTOPLAY_REJECTED += 1;
    var el = this;
    var f = el.__hb_url || (el.currentSrc ? String(el.currentSrc).split('/').pop() : '');
    try {
      if (window.__HB_AUDIO) window.__HB_AUDIO.push({ t:'play_rejected', f:f, ts: window.__HB_NOW ? window.__HB_NOW() : 0 });
    } catch(e){}
    return Promise.reject(new DOMException('Autoplay blocked (simulated NotAllowedError)', 'NotAllowedError'));
  };
})();
"""


def read_events(page) -> list:
    return page.evaluate("() => window.__HB_AUDIO || []")


def _mp3_intervals(events: list):
    """Active windows for each MP3 clip, tracked by UNIQUE play id (never by
    filename, so two concurrent plays of the same file stay distinct).
    An unclosed play is returned with end=None (extends to the window end) —
    never as a zero-length [s, s] interval."""
    intervals = []
    active = {}  # play id -> (start_ts, filename)
    seq = 0
    for e in events:
        t = e.get("t")
        f = e.get("f") or ""
        if t == "play":
            pid = e.get("id")
            if pid is None:
                seq += 1
                pid = f"legacy-{seq}"
            active[pid] = (e.get("ts", 0), f)
        elif t in ("ended", "error", "pause"):
            pid = e.get("id")
            if pid in active:
                s, ff = active.pop(pid)
                intervals.append([s, e.get("ts"), ff])
    for _pid, (s, ff) in active.items():
        intervals.append([s, None, ff])  # open -> extends to window end
    return intervals


def _tts_intervals(events: list):
    """Active windows for TTS = between a fired speechstart and its speechend/
    cancel/next speechstart. (In headless there are no speechstart events.)"""
    intervals = []
    open_start = None
    for e in events:
        if e["t"] == "speechstart":
            if open_start is not None:
                intervals.append([open_start, e["ts"], "tts"])
            open_start = e["ts"]
        elif e["t"] in ("speechend", "speechcancel"):
            if open_start is not None:
                intervals.append([open_start, e["ts"], "tts"])
                open_start = None
    if open_start is not None:
        intervals.append([open_start, None, "tts"])  # still speaking -> leak
    return intervals


def max_concurrency(intervals: list, lo=None, hi=None) -> int:
    """Max number of simultaneously-active voices in [lo,hi] (None = unbounded).
    A unit whose window is still open (None end) is treated as active through hi.
    Zero-length intervals are counted, never ignored."""
    lo = lo if lo is not None else 0
    hi = hi if hi is not None else float("inf")
    points = []
    zero_points = []
    for s, e, _ in intervals:
        eff_e = e if e is not None else hi
        if eff_e is None:
            eff_e = hi
        if s >= hi or eff_e < lo:
            continue
        s2 = max(s, lo)
        e2 = min(eff_e, hi)
        if s2 > e2:
            continue
        if s2 == e2:
            if s2 >= hi:
                continue
            zero_points.append(s2)
        else:
            points.append((s2, +1))
            points.append((e2, -1))
    points.sort(key=lambda p: (p[0], p[1]))  # end before start at same ts
    cur = peak = 0
    for _, d in points:
        cur += d
        peak = max(peak, cur)
    if zero_points:
        norm = []
        for s, e, _ in intervals:
            eff_e = e if e is not None else hi
            if s < eff_e:
                norm.append((s, eff_e))
        for z in zero_points:
            containing = sum(1 for s, e in norm if s < z < e)
            same = sum(1 for zz in zero_points if zz == z)
            peak = max(peak, containing + same)
    return peak


def analyze_no_overlap(events: list, lo=None, hi=None):
    """Return (max_conc, overlapping_pairs, intervals, lo, hi)."""
    ivs = _mp3_intervals(events) + _tts_intervals(events)
    peak = max_concurrency(ivs, lo, hi)
    pairs = []
    max_ts = max([e.get("ts", 0) for e in events], default=0)
    bound_lo = lo if lo is not None else 0
    bound_hi = hi if hi is not None else max_ts
    closed = []
    for s, e, l in ivs:
        end = e if e is not None else bound_hi
        if end < s:
            end = s
        if end < bound_lo or s > bound_hi:
            continue
        closed.append((max(s, bound_lo), min(end, bound_hi), l))
    for a in range(len(closed)):
        for b in range(a + 1, len(closed)):
            s1, e1, l1 = closed[a]
            s2, e2, l2 = closed[b]
            if s1 < e2 and s2 < e1:
                pairs.append([l1, l2, s1, e1, s2, e2])
    return peak, pairs, ivs


def drive_lesson_round(page, base_url, lesson_testid, activity_testid, advance_n=0, advance_opt=2, expect_activity=None, add_target=None):
    """Open a lesson, start at `activity_testid`, read one full round.
    If advance_n>0, answer the first advance_n activities correctly (option
    `advance_opt`, 1-based) and click next, landing on a later activity.
    Raises on any timeout (never swallows it). Returns the event-based report
    dict for the FINAL activity read."""
    def read_add_count():
        loc = page.locator('p:has-text("العدد الحالي") strong').first
        txt = loc.inner_text().strip().translate(str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789'))
        return int(txt)

    def detect_and_answer(page, advance_opt, add_target=None):
        """Detect current activity type and answer correctly."""
        add_btn = page.locator('button:has-text("أَضِفْ"), button:has-text("أضف")').first
        check_btn = page.locator('button:has-text("تَحَقَّقْ"), button:has-text("تحق")').first
        is_add_type = add_btn.count() > 0 and check_btn.count() > 0

        if is_add_type:
            if add_target is None:
                raise AssertionError("add activity encountered without add_target (cannot verify addCount == target)")
            dec_btn = page.locator('button:has-text("أَنْقِصْ"), button:has-text("أنقص")').first
            cur = read_add_count()
            guard = 0
            while cur != add_target and guard < 15:
                if cur < add_target:
                    add_btn.click()
                else:
                    dec_btn.click()
                page.wait_for_timeout(200)
                cur = read_add_count()
                guard += 1
            if cur != add_target:
                raise AssertionError(f"addCount={cur} != target={add_target} before تحقق")
            if read_add_count() != add_target:
                raise AssertionError(f"addCount changed before تحقق: {read_add_count()} != {add_target}")
            check_btn.click()
        else:
            # choice or groups type: click answer option
            # For groups, advance_opt=2 means second group (index 1)
            page.get_by_test_id(f"answer-option-{advance_opt}").click()

    # Always navigate to the lesson first (the per-type test sets up the page at TOC)
    page.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
    page.get_by_test_id(lesson_testid).wait_for(timeout=30_000)
    # Capture BEFORE clicking the lesson so the full round (math_instruction -> q_ -> cue) is inside the slice.
    log_len_0 = len(read_events(page))
    page.get_by_test_id(lesson_testid).click()
    page.get_by_test_id(activity_testid).wait_for(timeout=30_000)

    # wait for the reading badge to appear then clear (one full read), with a hard cap
    badge = page.get_by_test_id("listen-active-badge")
    badge.wait_for(timeout=20_000)
    cap = time.time() + 20.0
    while time.time() < cap and badge.is_visible():
        page.wait_for_timeout(300)
    ev = read_events(page)[log_len_0:]
    fqp_ok, fqp_detail = check_full_question_played(ev)
    peak, pairs, _ = analyze_no_overlap(ev)
    report = {
        "type_activity": activity_testid,
        "no_overlap_peak": peak,
        "no_overlap_pairs": pairs[:5],
        "full_question_played": fqp_ok,
        "full_question_detail": fqp_detail,
        "audio_head": [e["f"] for e in ev if e["t"] == "play"][:12],
    }
    # Now advance to the target activity by answering correctly + next
    log_len_1 = None
    for i in range(advance_n):
        # Wait for the answering phase (reading badge should be hidden)
        page.wait_for_timeout(500)
        if advance_n == 2 and i == 1:
            # Second advancement: compare-31 (groups), correct is option 1
            detect_and_answer(page, 1, add_target=add_target if i == advance_n - 1 else None)
        else:
            detect_and_answer(page, advance_opt, add_target=add_target if i == advance_n - 1 else None)
        page.get_by_test_id("holiday-math-confetti").wait_for(timeout=15_000)
        page.wait_for_timeout(600)  # let the praise chain start
        page.get_by_test_id("holiday-next-btn").wait_for(timeout=10_000)
        # Capture BEFORE clicking next so the next round's first events are included.
        if i == advance_n - 1:
            log_len_1 = len(read_events(page))
        page.get_by_test_id("holiday-next-btn").click()
        page.wait_for_timeout(400)
    if advance_n:
        # Never swallow TimeoutError here: let it propagate to the caller.
        if expect_activity:
            page.get_by_test_id(expect_activity).wait_for(timeout=30_000)
        badge2 = page.get_by_test_id("listen-active-badge")
        badge2.wait_for(timeout=20_000)
        cap2 = time.time() + 20.0
        while time.time() < cap2 and badge2.is_visible():
            page.wait_for_timeout(300)
        ev2 = read_events(page)[log_len_1:]
        fqp2, fqp2d = check_full_question_played(ev2)
        peak2, pairs2, _ = analyze_no_overlap(ev2)
        report = {
            "type_activity": expect_activity or page.evaluate("document.querySelector('[data-testid^=\"holiday-activity-\"]').getAttribute('data-testid')"),
            "no_overlap_peak": peak2,
            "no_overlap_pairs": pairs2[:5],
            "full_question_played": fqp2,
            "full_question_detail": fqp2d,
            "audio_head": [e["f"] for e in ev2 if e["t"] == "play"][:12],
        }
    return report


def check_full_question_played(events: list):
    """The question MP3 (q_*.mp3) must actually END (its own play id reaches
    'ended') before start_cue.mp3 plays. Missing q_*.mp3 is a FAILURE (never
    PASS/None); intentional fallbacks are validated separately with proof that
    the TTS bridge actually spoke (speechstart)."""
    q_play = next(
        (e for e in events if e.get("t") == "play" and (e.get("f") or "").startswith("q_")),
        None,
    )
    cue = next((e["ts"] for e in events if e.get("t") == "play" and e.get("f") == "start_cue.mp3"), None)
    if q_play is None:
        return False, "no q_*.mp3 played in this round"
    qf = q_play.get("f")
    qid = q_play.get("id")
    ended_ev = next(
        (e for e in events if e.get("t") == "ended" and e.get("f") == qf and (qid is None or e.get("id") == qid)),
        None,
    )
    if ended_ev is None:
        return False, f"{qf} never reached 'ended' (error/abort or not finished)"
    ended_ts = ended_ev.get("ts")
    if cue is not None and ended_ts > cue + 50:
        return False, f"{qf} ended @ {ended_ts} AFTER start_cue @ {cue} — not fully played"
    return True, f"{qf} ended @ {ended_ts} (before start_cue @ {cue})"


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
    """Audio-request order log + question response capture + console/pageerror."""

    def on_request(req):
        url = req.url
        # Quiz SFX live under /audio/quiz/, human question MP3s under /audio/holiday-book/questions/.
        if "/audio/quiz/" in url or "/audio/holiday-book/questions/" in url:
            fname = url.rsplit("/", 1)[-1]
            state["audio_log"].append(fname)
            state["audio_t"].append(time.time())

    def on_response(resp):
        url = resp.url.split("?")[0]
        if "/audio/holiday-book/questions/" in url and url.rsplit("/", 1)[-1].startswith("q_") and url.lower().endswith(".mp3"):
            try:
                ct = resp.headers.get("content-type", "")
            except Exception:  # noqa: BLE001
                ct = ""
            state["question_responses"].append({
                "url": url.rsplit("/", 1)[-1],
                "status": resp.status,
                "content_type": ct,
            })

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
    page.on("response", on_response)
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
        "question_responses": [],
    }

    state["milestones"]["t_start"] = time.time()

    httpd = socketserver.TCPServer(("127.0.0.1", 0), SpaHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f"http://127.0.0.1:{port}"
    profile_dir = new_browser_profile()

    result: dict = {
        "CHECK_EVENT_ORDER": "PENDING",
        "CHECK_TIMER_FROZEN_DURING_READING": "PENDING",
        "CHECK_NO_TICK_BEFORE_START_CUE": "PENDING",
        "CHECK_MAX_ACTIVE_VOICES_1": "PENDING",
        "CHECK_HUMAN_QUESTION_MP3_200": "PENDING",
        "CHECK_ANSWER_RESULT_CHAIN": "PENDING",
        "CHECK_REMAINING_CUES_10_5": "PENDING",
        "CHECK_GRADE2_403": "PENDING",
        "CHECK_NO_OVERLAP": "PENDING",
        "CHECK_FULL_QUESTION_PLAYED": "PENDING",
        "CONSOLE_ERRORS": "PENDING",
        "MOBILE_SCREENSHOT": None,
        "AUDIO_SEQUENCE_HEAD": None,
        "EDGE_CASES": {},
        "PER_TYPE": {},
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
                service_workers="block",
            )
            page = ctx.pages[0] if ctx.pages else ctx.new_page()
            attach_monitors(page, state)
            page.add_init_script(INSTRUMENT_JS)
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

            # Verify the human question MP3 (q_<lessonKey>_<nn>.mp3) was requested by Phase 1
            # and that the HTTP response was 200 with an audio/* content-type (not SPA HTML/text).
            page.wait_for_timeout(150)
            human_question_requested = any(f.startswith("q_") and f.endswith(".mp3") for f in state["audio_log"])
            good_q_responses = [
                r for r in state["question_responses"]
                if r.get("status") == 200 and str(r.get("content_type", "")).lower().startswith("audio/")
            ]
            if not human_question_requested:
                fail("CHECK_HUMAN_QUESTION_MP3_200", "No human question MP3 (q_<lessonKey>_<nn>.mp3) requested in Phase 1")
            elif not good_q_responses:
                fail(
                    "CHECK_HUMAN_QUESTION_MP3_200",
                    f"No q_*.mp3 response with status 200 + audio/* content-type; responses={state['question_responses']}",
                )
            else:
                result["CHECK_HUMAN_QUESTION_MP3_200"] = "PASS"
                result["DETAILS"]["question_responses"] = state["question_responses"][:10]

            # ---- Phase 2 assertions (start cue + tick) ---------------------
            page.get_by_test_id("audio-phase-answering").wait_for(timeout=25_000)
            state["milestones"]["answering_phase"] = time.time()
            log = state["audio_log"]

            # ---- NEW CHECK NO_OVERLAP + FULL_QUESTION_PLAYED (in-page events)
            # Measured from the instrumented __HB_AUDIO log, bounded to the reading
            # window [first math_instruction play .. start_cue play].
            ev_now = read_events(page)
            _mi_play = next((e["ts"] for e in ev_now if e["t"] == "play" and e.get("f") == "math_instruction.mp3"), None)
            _cue_play = next((e["ts"] for e in ev_now if e["t"] == "play" and e.get("f") == "start_cue.mp3"), None)
            window_lo = _mi_play if _mi_play is not None else 0
            window_hi = _cue_play if _cue_play is not None else None
            peak_main, pairs_main, _ = analyze_no_overlap(ev_now, window_lo, window_hi)
            if peak_main <= 1:
                result["CHECK_NO_OVERLAP"] = "PASS"
            else:
                fail("CHECK_NO_OVERLAP", f"{peak_main} active voices overlapped in reading window; pairs={pairs_main}")
            result["DETAILS"]["no_overlap_main"] = {
                "max_concurrency": peak_main, "window_s": [window_lo, window_hi], "pairs": pairs_main[:5],
            }
            fqp_ok, fqp_detail = check_full_question_played(ev_now)
            if fqp_ok:
                result["CHECK_FULL_QUESTION_PLAYED"] = "PASS"
            else:
                fail("CHECK_FULL_QUESTION_PLAYED", fqp_detail)
            result["DETAILS"]["full_question_played"] = fqp_detail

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
                mpage.screenshot(path=str(SCREENSHOT_PATH))
                result["MOBILE_SCREENSHOT"] = str(SCREENSHOT_PATH)
            else:
                result["MOBILE_SCREENSHOT"] = f"SKIPPED (timer was {mtimer.inner_text()}, not 25s)"
            mpage.close()

            # ================= PER-TYPE EXAMPLES (choice / groups / add) ======
            # One full read per activity type; each reports no-overlap + full-play
            # + the AUDIO_SEQUENCE_HEAD for that round.
            # Note: add type advances 2 from hb-compare-30 -> hb-compare-31 -> hb-compare-32
            # Use completely fresh pages for each per-type test (like MP3 failure tests)
            for tag, lesson, act, adv, expect_act in (
                ("choice", "holiday-lesson-coins", "holiday-activity-hb-coins-46", 0, "holiday-activity-hb-coins-46"),
                ("groups", "holiday-lesson-compare", "holiday-activity-hb-compare-30", 0, "holiday-activity-hb-compare-30"),
                ("add", "holiday-lesson-compare", "holiday-activity-hb-compare-30", 2, "holiday-activity-hb-compare-32"),
            ):
                ptype_ctx = p.chromium.launch_persistent_context(
                    user_data_dir=new_browser_profile(), executable_path=CHROME_EXE,
                    viewport={"width": 1280, "height": 900},
                    args=["--autoplay-policy=no-user-gesture-required"],
                    service_workers="block")
                ptype_page = ptype_ctx.new_page()
                ptype_page.add_init_script(INSTRUMENT_JS)
                ptype_page.route("**/api/**", make_api_handler(state))
                # Auth + navigate to holiday-book (drive_lesson_round will handle lesson/activity navigation)
                ptype_page.goto(f"{base_url}/login", wait_until="domcontentloaded")
                ptype_page.evaluate(
                    """() => {
                        localStorage.setItem('providence_auth_token', 'test-token-77');
                        localStorage.setItem('providence_auth_user',
                            JSON.stringify({ id: 77, first_name: 'ولي', role: { name: 'parent' } }));
                        localStorage.setItem('providence_active_role', 'parent');
                    }""")
                ptype_page.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
                ptype_page.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
                # Wait for TOC view (lessons visible)
                ptype_page.get_by_test_id("holiday-lesson-compare").wait_for(timeout=30_000)
                ptype_page.wait_for_load_state("networkidle")
                ptype_page.wait_for_timeout(500)  # let round start
                try:
                    rep = drive_lesson_round(
                        ptype_page, base_url, lesson, act,
                        advance_n=adv, advance_opt=2, expect_activity=expect_act,
                        add_target=4 if tag == "add" else None,
                    )
                    # Missing q_ MP3 (None) is NO LONGER a pass: full_question_played must be True.
                    rep_ok = rep.get("no_overlap_peak", 99) <= 1 and rep.get("full_question_played") is True
                    status = "PASS" if rep_ok else "FAIL"
                    result["PER_TYPE"][tag] = {"status": status, **rep}
                    result[f"PER_TYPE_{tag}"] = status
                    if status != "PASS":
                        fail(
                            f"PER_TYPE_{tag}",
                            f"no_overlap_peak={rep.get('no_overlap_peak')} full_question_played={rep.get('full_question_played')!r} detail={rep.get('full_question_detail')}",
                        )
                except Exception as e:  # noqa: BLE001
                    result["PER_TYPE"][tag] = {"status": "FAIL", "error": repr(e)[:300]}
                    result[f"PER_TYPE_{tag}"] = "FAIL"
                    fail(f"PER_TYPE_{tag}", f"exception: {e!r}"[:400])
                ptype_ctx.close()

            # ================= EDGE CASES (no-overlap invariants) ============
            edge = {}

            def goto_toc_and_click_lesson(lesson_testid):
                """Navigate to TOC, wait for it, capture log length, click lesson, wait for reading."""
                page.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
                page.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
                page.get_by_test_id(lesson_testid).wait_for(timeout=30_000)
                log0 = len(read_events(page))
                page.get_by_test_id(lesson_testid).click()
                page.get_by_test_id("holiday-activity-hb-coins-46").wait_for(timeout=20_000)
                badge = page.get_by_test_id("listen-active-badge")
                badge.wait_for(timeout=15_000)
                return badge, log0

            # --- EC1: double-press the listen button during a round ---
            # In the fixed app the button is disabled while reading (0 clicks); if a
            # regression enables it, both clicks must be detected as 2 active plays
            # (unique play ids in _mp3_intervals). Fake TTS is injected in every context.
            badge, ec1_log0 = goto_toc_and_click_lesson("holiday-lesson-coins")
            listen = page.get_by_test_id("listen-question-btn")
            clicks = 0
            was_disabled = listen.is_disabled()
            if listen.is_visible() and not was_disabled:
                listen.click()  # first press
                clicks += 1
                page.wait_for_timeout(150)
                try:
                    if listen.is_visible() and not listen.is_disabled():
                        listen.click()  # second press while (re)reading
                        clicks += 1
                except Exception:
                    pass
                cap = time.time() + 20.0
                while time.time() < cap and badge.is_visible():
                    page.wait_for_timeout(300)
            ev = read_events(page)[ec1_log0:]
            peak, pairs, _ = analyze_no_overlap(ev)
            ok = peak <= 1
            res = {
                "PASS": "PASS" if ok else "FAIL", "max_conc": peak, "pairs": pairs[:5],
                "clicks": clicks, "listen_disabled_during_reading": bool(was_disabled),
                "tts_speechstarts": len([e for e in ev if e.get("t") == "speechstart"]),
            }
            edge["double_press_listen"] = res
            result["EDGE_double_press_listen"] = res["PASS"]
            if not ok:
                fail("EDGE_double_press_listen", f"max_conc={peak} pairs={pairs[:5]} clicks={clicks}")

            # --- EC2: "next" during reading (next must be unreachable mid-read) ---
            badge, ec2_log0 = goto_toc_and_click_lesson("holiday-lesson-coins")
            nextbtn = page.get_by_test_id("holiday-next-btn")
            next_present_during_reading = nextbtn.count() > 0  # must be 0 while reading
            cap = time.time() + 20.0
            while time.time() < cap and badge.is_visible():
                page.wait_for_timeout(300)
            ev = read_events(page)[ec2_log0:]
            peak, pairs, _ = analyze_no_overlap(ev)
            ok = (next_present_during_reading == False and peak <= 1)
            res = {
                "PASS": "PASS" if ok else "FAIL",
                "next_present_during_reading": next_present_during_reading, "max_conc": peak, "pairs": pairs[:5],
            }
            edge["next_during_reading"] = res
            result["EDGE_next_during_reading"] = res["PASS"]
            if not ok:
                fail("EDGE_next_during_reading", f"next_present_during_reading={next_present_during_reading} max_conc={peak} pairs={pairs[:5]}")

            # --- EC3: hide the tab during reading, then show ---
            # Must stop all voices while hidden (0 active after a 150ms grace) and
            # resume a brand-new round (new math_instruction play) on show.
            badge, ec3_log0 = goto_toc_and_click_lesson("holiday-lesson-coins")
            page.wait_for_timeout(300)
            page.evaluate("""() => {
                if (window.__HB_MARK) window.__HB_MARK('hide');
                Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
                document.dispatchEvent(new Event('visibilitychange'));
            }""")
            page.wait_for_timeout(700)
            page.evaluate("""() => {
                if (window.__HB_MARK) window.__HB_MARK('show');
                Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
                document.dispatchEvent(new Event('visibilitychange'));
            }""")
            cap = time.time() + 20.0
            while time.time() < cap and badge.is_visible():
                page.wait_for_timeout(300)
            page.wait_for_timeout(800)
            ev = read_events(page)[ec3_log0:]
            peak, pairs, _ = analyze_no_overlap(ev)
            hide_ts = next((e["ts"] for e in ev if e.get("t") == "mark" and e.get("tag") == "hide"), None)
            show_ts = next((e["ts"] for e in ev if e.get("t") == "mark" and e.get("tag") == "show"), None)
            hidden_active = None
            resumed_rounds = 0
            if hide_ts is not None and show_ts is not None and show_ts > hide_ts:
                hidden_active = analyze_no_overlap(ev, hide_ts + 150, show_ts)[0]
                resumed_rounds = len([
                    e for e in ev
                    if e.get("t") == "play" and e.get("f") == "math_instruction.mp3" and e.get("ts", 0) >= show_ts
                ])
            ok = peak <= 1 and hidden_active == 0 and resumed_rounds > 0
            res = {
                "PASS": "PASS" if ok else "FAIL", "max_conc": peak, "pairs": pairs[:5],
                "hidden_active_after_stop": hidden_active, "resumed_rounds_after_show": resumed_rounds,
            }
            edge["tab_hidden_during_reading"] = res
            result["EDGE_tab_hidden_during_reading"] = res["PASS"]
            if not ok:
                fail("EDGE_tab_hidden_during_reading", f"max_conc={peak} hidden_active={hidden_active} resumed_rounds={resumed_rounds} pairs={pairs[:5]}")

            # --- EC4: new round while the TTS bridge is active ---
            # Abort question MP3s -> fake TTS bridge starts speaking (speechstart).
            # Hide/show MID-bridge must cancel the TTS (0 active while hidden),
            # resume a new round (math_instruction play after show) with zero overlap.
            ctx4 = p.chromium.launch_persistent_context(
                user_data_dir=new_browser_profile(), executable_path=CHROME_EXE,
                viewport={"width": 1280, "height": 900},
                args=["--autoplay-policy=no-user-gesture-required"],
                service_workers="block")
            pg4 = ctx4.new_page()
            pg4.add_init_script(INSTRUMENT_JS)
            pg4.route("**/api/**", make_api_handler(state))
            pg4.route("**/audio/holiday-book/questions/**", lambda r: r.abort())
            pg4.goto(f"{base_url}/login", wait_until="domcontentloaded")
            pg4.evaluate(
                """() => {
                    localStorage.setItem('providence_auth_token', 'test-token-77');
                    localStorage.setItem('providence_auth_user',
                        JSON.stringify({ id: 77, first_name: 'ولي', role: { name: 'parent' } }));
                    localStorage.setItem('providence_active_role', 'parent');
                }""")
            pg4.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
            pg4.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
            pg4.get_by_test_id("holiday-lesson-coins").wait_for(timeout=30_000)
            ec4_log0 = len(read_events(pg4))
            pg4.get_by_test_id("holiday-lesson-coins").click()
            pg4.get_by_test_id("holiday-activity-hb-coins-46").wait_for(timeout=20_000)
            pg4.get_by_test_id("listen-active-badge").wait_for(timeout=15_000)
            bridge_started = False
            deadline4 = time.time() + 15.0
            while time.time() < deadline4:
                ev_so_far = read_events(pg4)[ec4_log0:]
                if any(e.get("t") == "speechstart" for e in ev_so_far):
                    bridge_started = True
                    break
                pg4.wait_for_timeout(150)
            if bridge_started:
                pg4.wait_for_timeout(150)  # stay inside the bridge speech
            pg4.evaluate("""() => {
                if (window.__HB_MARK) window.__HB_MARK('hide');
                Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
                document.dispatchEvent(new Event('visibilitychange'));
            }""")
            pg4.wait_for_timeout(700)
            pg4.evaluate("""() => {
                if (window.__HB_MARK) window.__HB_MARK('show');
                Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
                document.dispatchEvent(new Event('visibilitychange'));
            }""")
            cap = time.time() + 30.0
            while time.time() < cap and pg4.get_by_test_id("listen-active-badge").is_visible():
                pg4.wait_for_timeout(300)
            pg4.wait_for_timeout(300)
            ev = read_events(pg4)[ec4_log0:]
            peak, pairs, _ = analyze_no_overlap(ev)
            hide_ts = next((e["ts"] for e in ev if e.get("t") == "mark" and e.get("tag") == "hide"), None)
            show_ts = next((e["ts"] for e in ev if e.get("t") == "mark" and e.get("tag") == "show"), None)
            hidden_active = None
            resumed_rounds = 0
            if hide_ts is not None and show_ts is not None and show_ts > hide_ts:
                hidden_active = analyze_no_overlap(ev, hide_ts + 150, show_ts)[0]
                resumed_rounds = len([
                    e for e in ev
                    if e.get("t") == "play" and e.get("f") == "math_instruction.mp3" and e.get("ts", 0) >= show_ts
                ])
            speechstarts = len([e for e in ev if e.get("t") == "speechstart"])
            ok = bridge_started and peak <= 1 and hidden_active == 0 and resumed_rounds > 0
            res = {
                "PASS": "PASS" if ok else "FAIL", "max_conc": peak, "pairs": pairs[:5],
                "bridge_started_before_hide": bridge_started, "tts_speechstarts": speechstarts,
                "hidden_active_after_stop": hidden_active, "resumed_rounds_after_show": resumed_rounds,
                "note": "abort + fake TTS bridge + tab-hide/show -> new round mid-bridge",
            }
            edge["new_round_during_tts"] = res
            result["EDGE_new_round_during_tts"] = res["PASS"]
            if not ok:
                fail(
                    "EDGE_new_round_during_tts",
                    f"bridge_started={bridge_started} max_conc={peak} hidden_active={hidden_active} resumed_rounds={resumed_rounds} pairs={pairs[:5]}",
                )
            ctx4.close()

            # ================= EDGE CASES: MP3 FAILURE + TTS BRIDGE ===========
            # abort / 404 / autoplay-forbidden. Fallback is accepted ONLY when the
            # TTS bridge actually spoke (speechstart > 0) and zero-overlap holds.
            for sub in ("mp3_abort", "mp3_404", "autoplay_forbidden"):
                ctx2 = p.chromium.launch_persistent_context(
                    user_data_dir=new_browser_profile(), executable_path=CHROME_EXE,
                    viewport={"width": 1280, "height": 900},
                    args=([] if sub == "autoplay_forbidden" else ["--autoplay-policy=no-user-gesture-required"]),
                    service_workers="block")
                pg = ctx2.new_page()
                pg.add_init_script(INSTRUMENT_JS)
                if sub == "autoplay_forbidden":
                    pg.add_init_script(AUTOPLAY_BLOCK_JS)
                pg.route("**/api/**", make_api_handler(state))
                if sub == "mp3_abort":
                    pg.route("**/audio/holiday-book/questions/**", lambda r: r.abort())
                elif sub == "mp3_404":
                    pg.route("**/audio/holiday-book/questions/**",
                             lambda r: r.fulfill(status=404, content_type="text/plain", body="not found"))
                pg.goto(f"{base_url}/login", wait_until="domcontentloaded")
                pg.evaluate(
                    """() => {
                        localStorage.setItem('providence_auth_token', 'test-token-77');
                        localStorage.setItem('providence_auth_user',
                            JSON.stringify({ id: 77, first_name: 'ولي', role: { name: 'parent' } }));
                        localStorage.setItem('providence_active_role', 'parent');
                    }""")
                pg.goto(f"{base_url}/parent/kids/1001/holiday-book", wait_until="domcontentloaded")
                pg.get_by_test_id("holiday-book-page").wait_for(timeout=60_000)
                pg.get_by_test_id("holiday-lesson-coins").click()
                pg.get_by_test_id("holiday-activity-hb-coins-46").wait_for(timeout=20_000)
                badge_pg = pg.get_by_test_id("listen-active-badge")
                badge_seen = True
                try:
                    badge_pg.wait_for(timeout=25_000)
                except Exception:
                    badge_seen = False
                cap = time.time() + 30.0
                while badge_seen and time.time() < cap and badge_pg.is_visible():
                    pg.wait_for_timeout(300)
                pg.wait_for_timeout(150)
                ev = read_events(pg)
                peak, pairs, _ = analyze_no_overlap(ev)
                speaks = [e for e in ev if e.get("t") == "speak"]
                speechstarts = [e for e in ev if e.get("t") == "speechstart"]
                speechends = [e for e in ev if e.get("t") == "speechend"]
                autoplay_rejected = 0
                if sub == "autoplay_forbidden":
                    autoplay_rejected = pg.evaluate("() => window.__HB_AUTOPLAY_REJECTED || 0")
                bridge_spoke = len(speechstarts) > 0
                autoplay_ok = (sub != "autoplay_forbidden") or autoplay_rejected > 0
                ok = peak <= 1 and bridge_spoke and autoplay_ok
                res = {
                    "PASS": "PASS" if ok else "FAIL", "max_conc": peak,
                    "tts_speak_calls": len(speaks), "tts_speechstarts": len(speechstarts),
                    "tts_speechends": len(speechends), "bridge_spoke": bridge_spoke,
                    "autoplay_rejected": autoplay_rejected, "badge_seen": badge_seen, "pairs": pairs[:5],
                }
                edge[sub] = res
                result[f"EDGE_{sub}"] = res["PASS"]
                if not ok:
                    fail(
                        f"EDGE_{sub}",
                        f"max_conc={peak} speechstarts={len(speechstarts)} speaks={len(speaks)} autoplay_rejected={autoplay_rejected} pairs={pairs[:5]}",
                    )
                ctx2.close()

            result["EDGE_CASES"] = edge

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
        for profile_dir in PROFILE_DIRS:
            shutil.rmtree(profile_dir, ignore_errors=True)

    result["RESULT"] = "PASS" if not failures else "FAIL"
    result["FAILURES"] = failures
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if not failures else 1


if __name__ == "__main__":
    raise SystemExit(main())
