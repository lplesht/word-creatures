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
   - `heSay`: the Hebrew with full niqqud (סֵפֶר). The phone reads it if there is no recording.
   - `emoji`: one emoji that a 7-year-old would name with exactly this word, not used by any other word. If there is no clear emoji, say so and suggest another word.
   - `category`: reuse an existing one (animal, food, nature, thing) or add a short one. The creature eats every word in `food`, so use it only for things people eat or drink. Words of one category are offered as distractors for each other.
   - `id`: same as `en`, with `-` instead of spaces.
3. If there are not exactly 5 words, or one already exists, ask before going on.
4. Show a table (emoji, English, Hebrew) and wait for approval.
5. Write `src/data/weeks/week-NN.json` with the next number, in the format of `week-01.json`.
6. Download each word's picture: `npm run art -- <id> "<Fluent Emoji name>"`, for example `npm run art -- dog "Dog face"`. The names are the folders in https://github.com/microsoft/fluentui-emoji/tree/main/assets. Look at every picture: it must clearly show this word and not resemble another word's picture. If there is none, suggest another word.
7. Record the Hebrew words: with the Speko tools, synthesize the five `heSay` texts in one call, each ending with a full stop and separated by blank lines (language `he`, voice `Nina`, provider `soniox:tts-rt-v2`; it costs less than a cent). Transcribe the result to check that every word is right, then `npm run voice -- <file.wav> "<heSay 1>" ... "<heSay 5>"`. Without Speko, skip this and tell the parent that the phone will read these words.
8. Run `npm ci` if needed, then `npm run validate && npm test && npm run build`.
9. Commit only the new week file, its pictures and `src/data/voice.json`. Pushing to `main` publishes the words to the children's phones, so ask before pushing.
