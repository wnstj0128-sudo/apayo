# APAYO v0.3 Anatomy performance

Measured on this Windows machine in headless Edge. Localhost, no network throttling. Desktop and mobile viewport measurements are not representative of every GPU or a physical phone. FPS samples are taken during continuous drag, not idle demand rendering. JS heap is NOT total process/GPU memory.

| Viewport | LOD | Layer | Ready ms | FPS | Draw calls | Triangles | JS heap MiB | Pick p95 ms |
|---|---|---|---:|---:|---:|---:|---:|---:|
| desktop | high | skin | 4305 | 60.0 | 27 | 1348456 | 53.9 | 0.20 |
| desktop | high | muscle | 3534 | 60.0 | 429 | 1674514 | 123.0 | 0.40 |
| desktop | high | skeleton | 4118 | 60.0 | 209 | 1415084 | 143.8 | 0.40 |
| desktop | high | organs | 2998 | 60.0 | 108 | 1401864 | 174.3 | 0.20 |
| mobile-viewport | low | skin | 1969 | 60.0 | 27 | 254414 | 29.7 | 0.20 |
| mobile-viewport | low | muscle | 704 | 60.0 | 429 | 221844 | 45.7 | 0.50 |
| mobile-viewport | low | skeleton | 605 | 60.0 | 209 | 222576 | 68.9 | 0.50 |
| mobile-viewport | low | organs | 534 | 60.0 | 108 | 220348 | 68.2 | 0.20 |

- desktop: FCP 608 ms, initial skin ready 4305 ms, renderer ANGLE (Intel, Intel(R) Arc(TM) 130V GPU (8GB) (0x000064A0) Direct3D11 vs_5_0 ps_5_0, D3D11).
- mobile-viewport: FCP 252 ms, initial skin ready 1969 ms, renderer ANGLE (Intel, Intel(R) Arc(TM) 130V GPU (8GB) (0x000064A0) Direct3D11 vs_5_0 ps_5_0, D3D11).

The raw JSON includes per-file ResourceTiming (network/read duration), frame samples, pick samples and errors. Ready time includes decode, BVH construction and React mounting. Cached files remain in the browser/useGLTF cache; immutable hashed URLs prevent stale content. GPU allocation sizes and physical mobile thermal behaviour were not measured. No claim of guaranteed 50–60/30 FPS across devices.

First navigation requests skin only; subsequent layers are lazy loaded. Per-layer files are under 9 MiB, so anatomical chunks and idle preloading were not added. All major source objects retain separate draw/pick identity. BVH uses CENTER construction and first-hit per mesh. Frustum culling and demand rendering are enabled. Desktop HIGH, tablet MEDIUM, mobile/data-saving LOW; user can override.
