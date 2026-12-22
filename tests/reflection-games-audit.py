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
SUN_LETTERS = {chr(code) for code in (0x062A, 0x062B, 0x062F, 0x0630, 0x0631, 0x0632, 0x0633, 0x0634, 0x0635, 0x0636, 0x0637, 0x0638, 0x0644, 0x0646)}


def fully_vowelled(text: str) -> list[str]:
    issues: list[str] = []
    previous_marks = ""
    previous_was_separator = True
    for index, character in enumerate(text):
        if character not in ARABIC_LETTERS:
            if character in ARABIC_MARKS:
                previous_marks += character
            elif character.isspace():
                previous_marks = ""
                previous_was_separator = True
            elif not character.isspace():
                previous_marks = ""
                previous_was_separator = True
            continue

        next_index = index + 1
        has_mark = next_index < len(text) and text[next_index] in ARABIC_MARKS
        sun_letter_assimilation = (
            character == "ل"
            and next_index + 1 < len(text)
            and text[next_index] in SUN_LETTERS
            and text[next_index + 1] == "\u0651"
        )
        is_initial_plain_alif = character == "ا" and previous_was_separator
        is_long_vowel = (
            (character == "ا" and ("\u064e" in previous_marks or "\u064b" in previous_marks))
            or (character == "و" and "\u064f" in previous_marks)
            or (character == "ي" and "\u0650" in previous_marks)
            or (character == "ى" and "\u064e" in previous_marks)
        )
        if not has_mark and not is_initial_plain_alif and not is_long_vowel and not sun_letter_assimilation:
            issues.append(f"unvowelled Arabic letter {character!r} at offset {index}")
        previous_marks = ""
        previous_was_separator = False
    return issues


def main() -> int:
    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    games = json.load(sys.stdin)
    issues: list[str] = []
    question_count = 0
    descending_count = 0

    def check_unique_solution(question: dict, expected: str) -> None:
        options = question["options"]
        matches = [option for option in options if option == expected]
        if len(matches) != 1:
            issues.append(f"{question['id']}: independent solution matched {len(matches)} options")
        answer_index = question.get("reponse_index")
        if answer_index is not None and options[answer_index] != expected:
            issues.append(f"{question['id']}: answer key disagrees with the independent solution")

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
            if data["kind"] == "sequence":
                terms = data["termes"]
                differences = [right - left for left, right in zip(terms, terms[1:])]
                if len(terms) != 4 or not differences or differences[0] <= 0 or any(step != differences[0] for step in differences):
                    issues.append(f"{question['id']}: independent sequence rule is not a positive regular step")
                else:
                    check_unique_solution(question, str(terms[-1] + differences[0]))
            elif data["kind"] == "mental":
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
                if checked is None or int(checked) != expected:
                    issues.append(f"{question['id']}: independent audit helper does not agree with mental calculation")
                check_unique_solution(question, str(expected))
            elif data["kind"] == "ordering":
                direction = data["direction"]
                if direction not in ("ascending", "descending"):
                    issues.append(f"{question['id']}: missing ordering direction")
                    continue
                descending = direction == "descending"
                descending_count += int(descending)
                ordered = sorted(data["items"], key=lambda item: item["valeur"], reverse=descending)
                separator = " > " if descending else " < "
                expected = separator.join(item["etiquette"] for item in ordered)
                check_unique_solution(question, expected)
                expected_prompt = "décroissant" if descending else "croissant"
                expected_explanation = "du plus grand au plus petit" if descending else "du plus petit au plus grand"
                if expected_prompt not in question["consigne_fr"] or expected_explanation not in question["explication_fr"]:
                    issues.append(f"{question['id']}: French wording does not match {direction} ordering")
                expected_ar_prompt = "تَنَازُلِيًّا" if descending else "تَصَاعُدِيًّا"
                if expected_ar_prompt not in question["consigne_ar"]:
                    issues.append(f"{question['id']}: Arabic wording does not match {direction} ordering")

    if issues:
        print("FAIL")
        for issue in issues:
            print(issue)
        return 1
    if question_count != 75 or descending_count < 10:
        print(f"FAIL: expected 75 questions and at least 10 descending orders; got {question_count} and {descending_count}")
        return 1
    print(f"PASS: independent blind solve for {question_count} questions ({descending_count} descending); reused audit_content.py language and arithmetic helpers")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
