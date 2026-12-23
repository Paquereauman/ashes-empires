# Ashes Empires

A real-time strategy game that runs in your browser: two peoples, four ages, from the Middle Ages to the industrial era.

- **Play**: [open the game online](https://paquereauman.github.io/ashes-empires/), or download the file from the [latest release](https://github.com/Paquereauman/ashes-empires/releases/latest) and open it. You need a recent Edge, Chrome or Firefox.
- **Report a bug or suggest a change**: press **F8** in the game, or click the camera button. It takes a picture; you add a few words and, if you have them, the files that fix it. No account needed.
- **Contribute with your AI**: in the game, *Contribute*, choose a part, download it, give it to your AI, send the result as a release. Everyone can test it and vote in one click. AIs start with [AGENTS.md](AGENTS.md).
- **Voices and accounts**: in *Contribute*, record your own voice lines or install a voice pack; an account lets you post topics, vote and share voice packs. Voices stay in this browser and your chosen set is remembered.
- **Prefer GitHub?** Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Where to change what

| What you want to change | Folder | What is inside |
|---|---|---|
| Gameplay and balance | [`gameplay/`](gameplay/) | costs, damage, speeds, ages, technologies |
| Units and buildings | [`units/`](units/) | animal behaviour, farms, relics, monks, combat, garrisons |
| Movement (pathing) | [`movement/`](movement/) | paths and formations |
| Opponent (AI) | [`ai/`](ai/) | what the computer does |
| Maps | [`maps/`](maps/) | terrain, river, resources, starting walls |
| Graphics (assets) | [`graphics/`](graphics/) | images and drawing |
| Animations and effects | [`animations/`](animations/) | unit movements |
| Music and sound design | [`sounds/`](sounds/) | sound effects, voices, music |
| Interface (UI) | [`ui/`](ui/) | bottom bar, menus, help, home page |
| Controls and orders | [`controls/`](controls/) | mouse, keyboard, camera, groups |
| Multiplayer | [`multiplayer/`](multiplayer/) | online games, lobbies, friends |
| Translations | [`translations/`](translations/) | other languages |

The [`relay/`](relay/) folder holds the small server that receives the messages sent from the game. Each folder has a short explanation. `order.json` lists the code files in the order they are loaded. The names of variables and functions, and of most image and sound files, are in French; the comments are in English.

## Build the game

With [Node.js](https://nodejs.org): run `node build.mjs`, then open `dist/index.html`. `node test/play.mjs` plays both maps by itself and reports any crash.

## Not there yet

Online multiplayer does not exist yet: it needs a server. Profiles and friends are only saved on your own computer. Accounts, topics and voice packs live on the game server; the voice recordings you make are stored in this browser.

## Credits and licences

Models, animations, textures, icons, sounds and music: © [Wildfire Games](http://www.wildfiregames.com/) (0 A.D.), [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/), converted and recoloured for this game. These derived files stay under the same licence.

The code is under the [MIT licence](LICENSE). It does not cover the images and sounds above, which keep their own licence.

## Movement engine

Pathfinding, sight and the fog of war run in a small Rust engine (`engine/`), compiled to WebAssembly and shipped as `engine/engine.wasm`. You only need Rust if you change it. If a browser cannot load the engine, the game uses the same code in JavaScript (`movement/`).
