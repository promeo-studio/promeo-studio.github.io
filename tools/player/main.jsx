import React from "react";
import { createRoot } from "react-dom/client";
import { ProjectViewer } from "@prompthon/promeo-player";
import logo from "./logo.svg?url";

// GitHub Pages does not host Community sessions or remote Capture. Keep restricted
// scenes locked and local practice available without probing a missing endpoint.
const staticHost = {
  async currentActor() { throw new Error("No account service on the static site"); },
  login() {
    window.alert("Open this project in its host application to sign in.\n请在提供此工程的应用中登录。");
  },
};

const query = new URLSearchParams(location.search);
const example = query.get("sample");
// Only fetch bundled, same-origin examples. Keep the existing deep links working.
const url = example === "capture" ? "/samples/Promeo-Capture.promeo"
  : example === "open-house" ? "/player/open-house.promeo"
  : example === "scenes" || query.get("scenes") === "1" ? "/samples/scenes.promeo"
  : example === "sections" || query.get("interactiveStops") === "1" ? "/samples/interactive-sections.prompthon.zip"
  : "/samples/signal-study.prompthon.zip";

const sample = await fetch(url)
  .then(response => response.ok ? response.blob() : null)
  .catch(() => null);

createRoot(document.getElementById("root")).render(
  <ProjectViewer logo={logo} sample={sample} sceneHost={staticHost}
    openError={sample ? undefined : "Unable to load the example. Choose a local project to continue."} />
);
