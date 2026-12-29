import React, { useEffect, useState } from "react";
import { VideoArchivePlayer } from "@prompthon/promeo-player";
import "./tutorial.css";

// The guide, recordings, questions and nested example all come from the
// downloaded archive. The website only supplies the surrounding navigation.
export function Tutorial({ zh, host }) {
  const url = zh ? "/samples/Promeo-Tutorial.zh.promeo" : "/samples/Promeo-Tutorial.promeo";
  const [source, setSource] = useState(null);
  const [failed, setFailed] = useState(false);
  const label = zh ? "互动教程" : "Tutorial";

  useEffect(() => {
    document.documentElement.lang = zh ? "zh-Hans" : "en";
    document.title = "Promeo · " + label;
    const abort = new AbortController();
    fetch(url, { signal: abort.signal })
      .then(response => {
        if (!response.ok) throw new Error("Tutorial unavailable");
        return response.blob();
      })
      .then(setSource)
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [url, zh, label]);

  const retry = <div className="tutorial-status" role="alert">
    {zh ? "未能打开教程。" : "The tutorial could not be opened."}{" "}
    <a href={location.href}>{zh ? "重试" : "Try again"}</a>
  </div>;
  const loading = <div className="tutorial-status" role="status">
    {zh ? "正在打开教程工程…" : "Opening the tutorial project…"}
  </div>;
  return (
    <main className="tutorial">
      <header className="tutorial-head">
        <a href="/" aria-label={zh ? "返回 Promeo 首页" : "Promeo home"}>
          <img alt="Promeo" src="/assets/promeo-Dark-Lockup.svg" width="121" height="32" />
        </a>
        <h1>{label}</h1>
        <a href={zh ? "?sample=tutorial&lang=en" : "?sample=tutorial&lang=zh"} lang={zh ? "en" : "zh-Hans"}>
          {zh ? "English" : "中文"}
        </a>
        <a href="/editor/" target="_blank" rel="noopener noreferrer">{zh ? "编辑器" : "Editor"} <span aria-hidden="true">↗</span></a>
        <a href={url} download className="tutorial-download" aria-label={zh ? "下载 .promeo 工程" : "Download .promeo project"}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
          </svg>
          <span>{zh ? "下载工程" : "Download .promeo"}</span>
        </a>
      </header>
      {failed ? retry : !source ? loading :
        <VideoArchivePlayer source={source} controls presentationControls
          sceneHost={host} fallback={loading} renderError={() => retry}
          renderMissingRenderers={() => retry} />}
    </main>
  );
}
