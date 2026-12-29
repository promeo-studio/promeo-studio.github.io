import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { defineConfig } from "vite";

const player = JSON.parse(readFileSync("node_modules/@prompthon/promeo-player/package.json", "utf8"));

export default defineConfig({
  base: "/player/",
  build: { target: "es2022", outDir: "../../player", emptyOutDir: false },
  plugins: [{
    name: "promeo-static-release",
    transformIndexHtml() {
      return [{ tag: "meta", attrs: { name: "generator", content: player.name + "@" + player.version }, injectTo: "head" }];
    },
    generateBundle() {
      const fileName = "MediaNotices.txt";
      this.emitFile({ type: "asset", fileName, source: readFileSync("node_modules/@prompthon/promeo-player/dist/" + fileName) });
      // Serve the exact base project from the download kit. This build does not
      // include the configuration preview or apply any of the kit's JSON files.
      const kit = readFileSync("../../samples/Promeo-Playback-Config.zip");
      const path = "Promeo-Playback-Config/open-house.promeo";
      const source = unzipSync(kit, { filter: entry => entry.name === path })[path];
      if (!source) throw new Error("Missing " + path);
      this.emitFile({ type: "asset", fileName: "open-house.promeo", source });
    },
  }],
});
