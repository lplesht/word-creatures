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
5. Write `src/data/weeks/week-NN.json` with the next number, in the format of `week-01.json`.
6. Download each word's picture: `npm run art -- <id> "<Fluent Emoji name>"`, for example `npm run art -- dog "Dog face"`. The names are the folders in https://github.com/microsoft/fluentui-emoji/tree/main/assets. Look at every picture: it must clearly show this word and not resemble another word's picture. If there is none, suggest another word.
7. Record the words yourself, in Hebrew and in English, without asking the parent about pronunciation:
   - With the Speko tools, synthesize the five words in one call, each ending with a full stop and separated by blank lines (language `he`, voice `Nina`, provider `soniox:tts-rt-v2`; under a cent). Use the plain spelling `he`, because niqqud makes this voice misread words; use niqqud only for a word that has `heSay`.
   - Transcribe the result (language `he`) and compare. If a word is wrong or two words run together, record it again, once plain and once with niqqud, and keep the right one.
   - `npm run voice -- <file.wav> "<word 1>" ... "<word 5>"` cuts and adds them. A single word lasts about 0.5 to 0.9 seconds; one that is clearly longer was probably misread (תפוח as "tapucha" lasted 1.1), so record it again.
   - For a Hebrew word with פ or כ after its first letter, the script prints whether the sound is hard (p, k) or soft (f, kh). Check it against the correct Hebrew: ספר is soft (sefer), ציפור is hard (tsipor). A transcription does not catch this. If it is wrong, set `heSay` with niqqud and record again. The check hears any silence, so another hard letter in the word (ת, ט, ק) can also cause "HARD".
   - English: one more call with the same voice (language `en-US`): `The word is: dog.` for each word, separated by blank lines. Transcribe it, then `npm run voice -- <file.wav> dog cat ...` keeps only the words.
   - Without Speko, skip this and tell the parent that the words wait for a recording (`npm test` fails on a word without one).
8. Run `npm ci` if needed, then `npm run validate && npm test && npm run build`.
9. Commit only the new week file, its pictures and `src/data/voice.json`. Pushing to `main` publishes the words to the children's phones, so ask before pushing.
