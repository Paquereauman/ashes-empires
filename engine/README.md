# Engine (Rust → WebAssembly)

The heaviest calculations of the game: pathfinding, connected zones, nearest target, fog of war.
`movement/04-engine.js` loads it and keeps a plain JavaScript version as a fallback.

`engine.wasm` is committed, so **you do not need Rust** to build the game. After changing `src/lib.rs`:

```
rustup target add wasm32-unknown-unknown
cd engine
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/engine.wasm engine.wasm
```
