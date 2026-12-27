# Visual islands

From this directory run `npm ci --ignore-scripts`. The published LiquidGlass package has a postinstall referring to its missing development dependency patch-package; runtime does not require that hook. esbuild's platform package is installed through the lockfile.

From the repository root run `node frontend/build.mjs`, then `python build.py`. Run `python qa/run-local.py` for regression checks. Runtime bundles are committed in public/vendor/world and copied to docs by build.py. Build metadata stays in frontend/build-meta for the bundle inclusion test.

scene.tsx mounts a React/Three island only inside #world-mount. glass.js enhances existing native buttons without replacing application state. logo.js renders our own wordmark mask with the licensed Liquid Logo shader. Training, storage, scoring and Telegram handlers remain in the original application.

All runtime assets and fonts are local. Modules load on visibility or idle; WebGL failure leaves native content usable. The pause control, reduced-motion, hidden document and offscreen observers limit animation. No telemetry service was added.

The decorative scene island is now retained as source only: the loader no longer requests scene.js. The home learning example is native src/hero-graph.js / SVG. Mobile/coarse-pointer clients do not request the glass or logo modules; CSS and semantic buttons remain.
