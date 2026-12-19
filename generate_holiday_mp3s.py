import json, asyncio
from pathlib import Path
import edge_tts

MANIFEST = Path("public/audio/holiday-book/questions/_MANIFEST.json")
OUT = Path("public/audio/holiday-book/questions")
VOICE = "ar-TN-ReemNeural"

async def main():
    data = json.load(open(MANIFEST, encoding="utf-8"))
    # Type-independent filter: iterate ALL manifest items (any type).
    # Filename rule mirrors src/features/holiday-book/utils/holidayBookAudio.ts
    # (single source of truth): q_<lessonKey>_<id.split("-")[-1]>.mp3
    qs = list(data)
    print(f"Questions found: {len(qs)}")
    # Spoken-first: generate from `spoken` (audible wording), falling back to
    # `question` (screen text). Force-regenerate ONLY items whose spoken text
    # differs from the screen text — their on-disk MP3s still hold the old
    # raw question; every other existing file is kept as-is (skip-if-exists).
    force_ids = [q["id"] for q in qs if q.get("spoken") and q["spoken"] != q["question"]]
    print(f"Force regenerate ({len(force_ids)}): " + ", ".join(force_ids))
    made = 0
    for q in qs:
        nn = q["id"].split("-")[-1]
        fp = OUT / f"q_{q['lessonKey']}_{nn}.mp3"
        text = q.get("spoken") or q["question"]
        if fp.exists() and q["id"] not in force_ids:
            made += 1
            continue
        await edge_tts.Communicate(text, VOICE).save(str(fp))
        made += 1
        print("OK", fp.name)
    print(f"Total ready: {made}")

asyncio.run(main())
