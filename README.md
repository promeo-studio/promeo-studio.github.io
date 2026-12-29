# Promeo website

Static product site for [promeo.app](https://promeo.app/). Serve this directory with any local static server to preview it. GitHub Pages serves the root of main.

The screenshot shows the Signal Study sample from the Promeo Video SDK. The brand assets include transparent marks and wordmarks for dark and light backgrounds, square avatar art, and PNG favicons.

## Rebuild the public player

From `tools/player`, run `npm ci` and `npm run build` with Node 24. The build uses the locked npm release and writes the static player, media notices and the original invitation from the configuration kit to `player/`. Serve the repository root to check the result. The static site supports local practice and progress. For sign-in or remote Capture, use a connected host application.

Check `/player/`, `/player/?sample=sections`, `/player/?sample=scenes`, `/player/?sample=capture` and `/player/?sample=open-house`. Refresh a completed practice session to verify local resume. Check the older `?interactiveStops=1` and `?scenes=1` links as well. Commit the source and generated files together.

## Interactive tutorial

The homepage Tutorial link opens `/player/?sample=tutorial`. It chooses one portable file based on browser language. Add `&lang=zh` or `&lang=en` to choose explicitly. Each language has its own project ID for local resume. Downloading the file retains the four silent editor recordings, animated title, six scenes, practice question and nested invitation. The tutorial does not collect RSVPs.

From `tools/player`, run `npm run tutorial` to edit and rebuild both archives after changing `tutorial.mjs`. The generator reads the recordings from the English project, so keep that file available. To replace the recordings, pass `npm run tutorial -- /path/to/clips` with `title.mp4`, `sheet.mp4`, `capture.mp4` and `share.mp4` in that folder. Use 1280 × 720 H.264 with 32 fps and update the frame counts in the generator. The title and export clips show the public editor. Sheet and Capture show Editor UI 0.3.3.

Test both languages from the homepage. Play the clips to the end, move the divider, open the nested invitation, select a time, finish and return. Check the file format answer and finish the tutorial. Reopen it in the same browser to verify resume. Confirm that Docs still opens the reference site and the default Player still opens Signal Study.
