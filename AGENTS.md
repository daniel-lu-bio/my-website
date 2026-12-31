# For any AI

ChatGPT, Codex, and Claude may change anything here. When Daniel asks for a change, make it and save it to `main`. It goes live in a minute or two.

1. **This repository is public.** Put nothing private here, not even in a commit message.
2. **Never edit `system/data/`.** Scripts write those locked copies, and would undo your change. Their sources are in his private repositories: start with the `AGENTS.md` in the one that holds his map.
3. Public pages are plain HTML, with their look in `styles/style.css`. `system/index.html` is the frame of his private page.
4. Edit only the lines that need it. Don't rewrite a whole file for a small change.
5. Words on the public pages are Daniel's: write them in his own voice, short and plain.
6. Keep one change to a commit, so it's easy to undo. Never force a push.
7. Test with `python3 scripts/daily-check.py` and `node scripts/privacy-guard.mjs`.
