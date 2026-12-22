import importlib.util
import json
import sys
from pathlib import Path


AUDIT_PATH = Path(r"C:\Users\User\voice_work\review_scripts\audit_content.py")
SPEC = importlib.util.spec_from_file_location("existing_content_audit", AUDIT_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"Cannot load existing audit helpers: {AUDIT_PATH}")
AUDIT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(AUDIT)

ARABIC_LETTERS = set(chr(code) for code in range(0x0621, 0x064B))
ARABIC_MARKS = set(chr(code) for code in range(0x064B, 0x0653)) | {"\u0670"}


def fully_vowelled(text: str) -> list[str]:
    issues: list[str] = []
    previous_marks = ""
    previous_was_separator = True
    for index, character in enumerate(text):
        if character not in ARABIC_LETTERS:
            if character in ARABIC_MARKS:
                previous_marks += character
            elif not character.isspace():
                previous_marks = ""
                previous_was_separator = True
            continue

        next_index = index + 1
        has_mark = next_index < len(text) and text[next_index] in ARABIC_MARKS
        is_initial_plain_alif = character == "ا" and previous_was_separator
        is_long_vowel = (
            (character == "ا" and "\u064e" in previous_marks)
            or (character == "و" and "\u064f" in previous_marks)
            or (character == "ي" and "\u0650" in previous_marks)
        )
        if not has_mark and not is_initial_plain_alif and not is_long_vowel:
            issues.append(f"unvowelled Arabic letter {character!r} at offset {index}")
        previous_marks = ""
        previous_was_separator = False
    return issues


def main() -> int:
    games = json.load(sys.stdin)
    issues: list[str] = []
    question_count = 0
    for game in games:
        issues.extend(f"{game['id']}.titre_ar: {item}" for item in fully_vowelled(game["titre_ar"]))
        for question in game["questions"]:
            question_count += 1
            for field in ("consigne_ar", "explication_ar"):
                text = question[field]
                issues.extend(f"{question['id']}.{field}: {item}" for item in fully_vowelled(text))
                for pattern_issue in AUDIT.check_language_patterns(text):
                    issues.append(f"{question['id']}.{field}: {pattern_issue}")

            data = question["donnees"]
            if data["kind"] == "mental":
                operation = data["operation"]
                operands = data["operands"]
                if operation == "addition":
                    prompt = f"{operands[0]} + {operands[1]}"
                    expected = operands[0] + operands[1]
                elif operation == "double":
                    prompt = f"{operands[0]} * 2"
                    expected = operands[0] * 2
                else:
                    prompt = f"{operands[0]} - {operands[1]}"
                    expected = operands[0] - operands[1]
                checked = AUDIT.eval_math_prompt(prompt, "direct")
                answer = AUDIT.parse_number_token(question["options"][question["reponse_index"]])
                if checked is None or int(checked) != expected or answer is None or int(answer) != expected:
                    issues.append(f"{question['id']}: independent audit helper does not agree with mental calculation")

    if issues:
        print("FAIL")
        for issue in issues:
            print(issue)
        return 1
    print(f"PASS: reused audit_content.py language and arithmetic helpers for {question_count} questions")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
