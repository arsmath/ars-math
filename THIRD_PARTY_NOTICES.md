# Third-party notices

| Component | Version | License / source |
|---|---|---|
| Motion | 12.23.26 | MIT, Motion B.V.; src/vendor/MOTION-LICENSE.txt; https://github.com/motiondivision/motion |
| React / React DOM | 19.3.1 | MIT, Meta Platforms; public/vendor/world/licenses/React.txt; https://github.com/facebook/react |
| React Three Fiber | 9.8.2 | MIT, Poimandres; public/vendor/world/licenses/React-Three-Fiber.txt; https://github.com/pmndrs/react-three-fiber |
| Three.js | 0.180.0 | MIT, Three.js Authors; public/vendor/world/licenses/Three.txt; https://github.com/mrdoob/three.js |
| ShaderGradient React | 2.4.25 | MIT declared in package and upstream README, ruucm / stone-skipper; https://github.com/ruucm/shadergradient |
| LiquidGlass | 1.0.3 | MIT declared in published package; https://github.com/ybouane/liquidglass |
| Liquid Logo shader | source snapshot | MIT, Copyright (c) 2025 Alan Ang; full notice public/vendor/world/LIQUID-LOGO-LICENSE.txt; https://github.com/collidingScopes/liquid-logo |
| camera-controls | 3.1.0 | MIT; notice in public/vendor/world/licenses |
| three-stdlib | 2.36.1 | MIT; notice in public/vendor/world/licenses |
| Geologica / Onest | variable font snapshots | SIL OFL 1.1; public/vendor/fonts/*-OFL.txt; https://github.com/google/fonts |

Bundled dependency copyright notices are retained in the adjacent *.LEGAL.txt files. Additional published dependency licenses are copied into public/vendor/world/licenses. ShaderGradient and LiquidGlass packages declare MIT but do not ship a standalone license file; their declarations and package metadata are retained there. Liquid Logo's fragment shader was adapted to our green palette and a locally drawn Arsinus wordmark; it does not use a third-party logo.

Source versions and integrity records are pinned in frontend/package-lock.json. esbuild is a build tool, not a browser runtime. Installed design and engineering skills are development tools outside the published application. Supabase, Strix and Context7 services are not bundled in the website; see TOOLKIT.md for their actual status.
