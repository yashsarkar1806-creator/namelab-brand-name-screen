# NameLab: brand name screening for marketers

An in-browser tool that screens brand-name candidates before a team gets attached to one. Paste names and the rivals you must not sound like, and it scores each name, gives a Shortlist / Maybe / Drop call with plain-English reasons, and exports the result. It also generates coined name ideas and scores a spoken "spell-back" test.

**Live demo:** https://yashsarkar1806-creator.github.io/namelab-brand-name-screen/?demo

> Portfolio project. The demo brand ("Dewleaf"), candidate names and rival brands are **fictional, synthetic data**. Rules are simple heuristics: this is **not legal advice and not a trademark search**.

## Why it exists
Naming and rebrand work is full of avoidable mistakes: a name nobody can spell, one that sounds like a competitor, or one that means something unfortunate in a market's language. This tool turns that checklist into a repeatable first-pass screen, then points you to the real-world tests (trademark register, spell-back with people).

## What it does
- **Screen names:** score 0 to 100 from pronounceability, spelling risk, length, social-handle fit, distinctiveness and rival look-alikes.
- **Distinctiveness:** labels a name Descriptive, Suggestive or Coined/arbitrary against a small category word list (skincare, coffee, snacks, SaaS, fintech, fitness).
- **Rival check:** spelling distance plus a sound-alike key (so "Dewleef" collides with "Dewleaf").
- **Meaning check:** tiny illustrative English/Hindi list of negative words (e.g. "sasta" = cheap undermines a premium brand). Not exhaustive: ask native speakers.
- **Generate ideas:** reproducible (seeded) coined names, filtered by minimum score.
- **Spell-back test:** read a name aloud to people, paste what they typed; get exact-match % with a 95% Wilson interval and the most common misspellings.
- **Export:** CSV and Markdown.

## Run it
Static files, no build and no dependencies.

    open index.html          # or: python3 -m http.server
    node --test test/core.test.js     # 21 unit tests
    npm i jsdom && node test/smoke.js # optional UI smoke test

## Method
Score = 20% pronounceability + 20% spelling + 10% length + 10% handle + 20% distinctiveness + 20% rival distance, minus 15 per negative-meaning flag. Shortlist needs a score of 75+, no meaning flags, rival similarity under 70%, decent pronounceability/spelling and not Descriptive. All weights and word lists are in `core.js` and meant to be edited.

## Honest limitations
- Heuristics, not linguistics: syllable counts and sound-alike keys are approximate and English-biased.
- The word lists are small illustrations. Real naming needs native-speaker review per market.
- No domain, social or trademark lookups: those need official registers.

## How I'd use it in a real project
Screen 30 to 50 candidates, shortlist about 5, run the spell-back test and a quick audience survey, then clear the survivors on the official trademark registers (IP India, IP Australia, USPTO) and domain/handle checks.

## Licence
MIT, see [LICENSE](LICENSE). Built by Yash Sarkar.
