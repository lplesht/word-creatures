---
name: add-words
description: Add the weekly 5 English words to the game's word bank. Use when the parent gives words to add (in English or Hebrew), for example "add words" or "מילים לשבוע".
---

# Add the weekly words

The parent gives 5 words, in Hebrew or English. Reply to them in Hebrew.

1. Read every file in `src/data/weeks/` to know which words and emoji are taken.
2. For each word fill in:
   - `en`: lowercase, the simplest word a young child would use.
   - `he`: the everyday Hebrew word, without niqqud.
   - `heSay` (optional): the Hebrew with niqqud, only when it is a homograph that could be read as another word (ספר). Decide this yourself; never ask the parent about pronunciation.
   - `emoji`: one emoji that a 7-year-old would name with exactly this word, not used by any other word. If there is no clear emoji, say so and suggest another word.
   - `category`: reuse an existing one (animal, food, nature, thing) or add a short one. The creature eats every word in `food`, so use it only for things people eat or drink. Words of one category are offered as distractors for each other.
   - `id`: same as `en`, with `-` instead of spaces.
3. If there are not exactly 5 words, or one already exists, ask before going on.
4. Show a table (emoji, English, Hebrew) and wait for approval.
5. Write `src/data/weeks/week-NN.json` with the next number, in the format of `week-01.json`. Week N opens on its Tuesday (`weekRelease(N)` in `src/words.ts`: week 1 is 2026-12-22, then every 7 days). Never change the words of a week that is already open, and never add a week whose Tuesday has passed without telling the parent that it opens at once. With the words, add one or more shop items (`FASHION` in `src/engine/fashion.ts`) and treasures (`TREASURES` in `src/engine/treasure.ts`) with `week: N`, appended at the end of each list; a new head treasure also needs a `HATS` drawing in `Creature.tsx`, and a new shop item a drawing in `Fashion.tsx`. Their names need recordings too.
6. Download each word's picture: `npm run art -- <id> "<Fluent Emoji name>"`, for example `npm run art -- dog "Dog face"`. The names are the folders in https://github.com/microsoft/fluentui-emoji/tree/main/assets. Look at every picture: it must clearly show this word and not resemble another word's picture. If there is none, suggest another word.
7. Make the speech yourself, in Hebrew and in English. Never ask the parent to listen or about pronunciation:
   - With the Speko tools, synthesize the five Hebrew words in one call and the five English words in another: each word ends with a full stop, with blank lines between them, voice `Sulafat`, provider `google-tts:gemini-3.8-flash-tts` (about a cent in all). Hebrew: language `he`, plain spelling, or `heSay` where there is one, instructions "Read each Hebrew word on its own, slowly and clearly, warm and cheerful, to a 7-year-old child. Native Israeli accent. Pause one second between words." English: language `en-US`, the same instructions with "American accent".
   - Transcribe both and compare every word.
   - `npm run voice -- <file.wav> "<word 1>" ... "<word 5>"` cuts and adds them. If it prints "ODD LENGTH", the cut or the reading is wrong.
   - For a Hebrew word with פ or כ after its first letter, it prints whether the sound is hard (p, k) or soft (f, kh). Check it against the correct Hebrew: ספר is soft (sefer), ציפור is hard (tsipor). A transcription does not catch this. The check hears any silence, so another hard letter in the word (ת, ט, ק) can also cause "HARD".
   - If anything is wrong, set `heSay` with full niqqud and record that word again.
   - Without Speko, tell the parent that the words wait for a recording (`npm test` fails on a word without one).
8. Run `npm ci` if needed, then `npm run validate && npm test && npm run build`.
9. Commit only the new week file, its pictures and `src/data/voice.json`. Pushing to `main` publishes the words to the children's phones, so ask before pushing.
