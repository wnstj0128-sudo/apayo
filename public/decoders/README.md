# Local decoder distribution

These unmodified runtime decoder files are copied by `scripts/prepare-anatomy.mjs` from the installed `three@0.186.1` package under `examples/jsm/libs/`.

- `draco/`: Three's glTF-targeted Google Draco JS/WASM decoder. Apache-2.0; full license and upstream README are adjacent. `UPSTREAM.md` describes the Draco 1.5.7 encoder package used by our asset build.
- `basis/`: Basis Universal JS/WASM transcoder for future KTX2 assets. Apache-2.0; full license and upstream README are adjacent. Current skin GLBs embed PNG maps and do not request this transcoder.
- `THREE-LICENSE`: Three.js MIT license.

No external CDN is required at runtime. Keep license files with the decoders when redistributing. The generator copies binary/JS files and upstream READMEs; the checked-in license files remain in place.
