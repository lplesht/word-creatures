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
   - `emoji`: one emoji that a 7-year-old would name with exactly this word, not used by any other word. If there is no clear emoji, say so and suggest another word.
   - `category`: reuse an existing one (animal, food, nature, thing) or add a short one. Words of one category are offered as distractors for each other.
   - `id`: same as `en`, with `-` instead of spaces.
3. If there are not exactly 5 words, or one already exists, ask before going on.
4. Show a table (emoji, English, Hebrew) and wait for approval.
5. Write `src/data/weeks/week-NN.json` with the next number, in the format of `week-01.json`.
6. Run `npm ci` if needed, then `npm run validate && npm test && npm run build`.
7. Commit only the new file. Pushing to `main` publishes the words to the children's phones, so ask before pushing.
