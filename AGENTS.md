# Guide for AIs (and people in a hurry)

Ashes Empires: an isometric strategy game that runs in a browser. Plain JavaScript, canvas 2D and WebGL 2, no framework, no dependency. One command turns the folders into a single HTML file.
Repository: https://github.com/Paquereauman/ashes-empires

## Work in three steps

1. Choose **one** part and one small idea. `parts.json` says which files belong to which part, and each folder has a short README.
2. Change as few files as possible and keep their names.
3. Check, then send:

```
node build.mjs        # writes dist/index.html, open it in a browser
node test/play.mjs    # plays both maps by itself at high speed; must end with "play: all good"
```

**To send, without an account**: in the game, *Contribute* → the part → *Send a release* → drop the changed files (same names, 10 files and 5 MB at most). Or open a pull request. The rest is automatic: check, trial link, vote, then an admin decides.

If you only received a part of the game, you cannot run it: say so, and give back complete files, never extracts.

## What to know about the code

- All scripts are joined in the order of `order.json` and share **one global scope**: a new global name must not exist anywhere else. Search before you add one. A new script must be added to `order.json`, which only a pull request can do.
- Names are in French, texts shown to players are in **English**.
- `S` is the current game, `S.ents` all units and buildings, `S.r` the resources. `pas(1/30)` advances the game by one step, `image(t)` draws. Never change the game from the drawing code.
- `window.JEU` lets you drive the game from the console: `JEU.demarrer(1)`, `JEU.pas(10)` (ten seconds), `JEU.unites`, `JEU.batiments`.
- Images and sounds are found by their file name. `name.1.ogg`, `name.2.ogg`… are variants played at random.
- Movement also exists in Rust (`engine/`, compiled to `engine.wasm`), with a JavaScript fallback: keep both the same.

| French | English | French | English |
|---|---|---|---|
| `nouvelle` | new game | `ordre` | order |
| `lancer` | send units | `batir` | build |
| `unite`, `batiment` | unit, building | `bete` | animal |
| `mur`, `porte`, `tour` | wall, gate, tower | `chemin` | path |
| `recolte` | gathering | `foi` | faith (monks) |
| `rendu` | drawing | `carte` | map |

## Rules

- Original work only: nothing taken from a commercial game, no trademark, no copied text, image or sound. Give the author, the link and the licence of every image and sound (compatible with CC BY-SA 3.0).
- No network call, no tracking, no external library.
- Style: medieval, sober, readable. No thick black outlines, no flags, no "mobile game" look.
- Do not touch `relay/`, `.github/` or `build.mjs` in a gameplay suggestion.
- Say honestly what you did not test.
