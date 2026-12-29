# Promeo website

Static product site for [promeo.app](https://promeo.app/). Serve this directory with any local static server to preview it. GitHub Pages serves the root of main.

The screenshot shows the Signal Study sample from the Promeo Video SDK. The brand assets include transparent marks and wordmarks for dark and light backgrounds, square avatar art, and PNG favicons.

## Rebuild the public player

From `tools/player`, run `npm ci` and `npm run build` with Node 24. The build uses the locked npm release and writes the static player, media notices and the original invitation from the configuration kit to `player/`. Serve the repository root to check the result. The static site supports local practice and progress. For sign-in or remote Capture, use a connected host application.

Check `/player/`, `/player/?sample=sections`, `/player/?sample=scenes`, `/player/?sample=capture` and `/player/?sample=open-house`. Refresh a completed practice session to verify local resume. Check the older `?interactiveStops=1` and `?scenes=1` links as well. Commit the source and generated files together.
