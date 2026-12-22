---
name: jeux-primaire-tn
description: Build and validate offline Tunisian primary-school games in the Providence PWA using verified curriculum ranges, TDD, independent solving, and RTL browser checks.
---

# Jeux primaire TN

## Workspace and write safety

- Never access the parent ERP at `C:\laragon\www\providence` (no reads unless specifically requested; never write, create, delete, or run Git there). Leave its empty `docs\jeux` directory untouched unless the owner explicitly instructs otherwise.
- Write only under `C:\laragon\www\providence-pwa-live` or `C:\Users\User\voice_work`.
- Immediately before every series of writes, run `Get-Location` and display its result. Stop if the current directory is outside either allowed root.
- Use absolute paths for all write operations. Inspect target files first; do not overwrite unrelated or unreviewed work.
- Do not commit to `main` or `origin/main`, deploy, or push without explicit approval. Do not use a CDN or external API; the games must work offline.

## Curriculum and licenses

- Use only competencies and numeric ranges explicitly confirmed in `docs/jeux/competences.md`, retaining their document/page references. Do not infer extra ranges from app code.
- The curriculum evidence is scanned Tuniclass material labelled official, not cross-checked with the Ministry; state this limitation.
- Do not make grade 5 or 6 games until their numeric bounds are fixed with an exact document and page reference.
- Treat “odd one out” as an unverified hypothesis for grade 3 and exclude it unless an appropriate reference is found. Use documented number ordering/classification instead.
- Do not reuse code from `mcronberg/soduku`; its package metadata says ISC but the repository has no `LICENSE` file. If code from MIT-licensed `robatron/sudoku.js` is reused, preserve the copyright credit and MIT license text.

## Pilot workflow

1. Confirm branch and HEAD before editing. Preserve all existing games and stories.
2. Add tests first for generation, an independent solver, and the game validator; run them and capture the expected failure before implementing generators.
3. Generate five games each for numeric sequences, mental calculation, and number ordering (15 generated pilot games total). Do not hand-author fixed question content. Stay within the documented grade-3 domain and documented mental-calculation items.
4. Each game has exactly one correct option. The independent solver must not read `reponse_index`; for sequences, test data records the intended rule and proves no competing simple rule selects another option.
5. Validate schema, unique IDs, duplicates, numeric bounds, answer index, absence of the answer from displayed data, equivalent distractors, and explanation consistency. Reuse/extend `scripts/validate-kids-content.mjs` and `C:\Users\User\voice_work\review_scripts\audit_content.py` without changing outside allowed roots.
6. Preserve the `KidsGame`/`KidsGameQuestion` model. Adapt validated zero-based `reponse_index` to `correctIndex` at the import boundary.
7. Require fully vowelled Arabic appropriate to grade 3, French, Tunisian context where relevant (dinar/millime), Latin digits, and no violence, religion, politics, or brands.
8. Use real Playwright browser checks at 390×844 and RTL, verify offline with zero external requests, ensure comparison symbols and number order render correctly in RTL, and save screenshots with dimensions and SHA-256 under an allowed root.
9. Run lint, typecheck, build, `node scripts/validate-kids-content.mjs`, `python verify_holiday_book_question_voice_flow.py`, and `python tests/section_switch_regression.test.py`. Check all 60 question MP3s in `public` and `dist` remain hash-identical.
10. Blindly review generated sequence and mental-calculation games without looking at `reponse_index`; reject disagreements. Prepare local `TEACHER_REVIEW_jeux.md` for a Tunisian teacher.
11. Stop after the grade-3 pilot. Report verified/unverified findings, created files with absolute paths, sizes and SHA-256, commit hash, and repository status. Do not start other grades, push, or deploy without approval.
