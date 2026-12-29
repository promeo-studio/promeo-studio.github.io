/** Rebuild the bilingual tutorial with Node 24. Reuse its embedded recordings
 * or pass a directory with fresh title/sheet/capture/share MP4s. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  createDocument,
  createIssue,
  defaultLayer,
  defaultScene,
  defaultSegment,
  enableCapture,
  projectData,
  scenes,
  VIDEO_KINDS,
  withCapture,
} from "@prompthon/promeo-contracts";
import { encodeVideoArchive, readVideoArchive, PROMEO_MIME } from "@prompthon/promeo-encoder";

const file = (lang) =>
  new URL("../../samples/Promeo-Tutorial" + (lang === "zh" ? ".zh" : "") + ".promeo", import.meta.url);
const fps = 32;
const source = process.argv[2];
const media = new Map();
const hash = (data) => createHash("sha256").update(data).digest("hex");
function register(id, name, mimeType, data, extra = {}) {
  const sha256 = hash(data);
  media.set(id, data);
  return { id, name, version: sha256.slice(0, 12), sha256, size: data.length, mimeType, ...extra };
}

// Screen recordings have no audio. Keep the frame counts explicit so the
// authored page ends with its clip, including after offline playback.
const clips = {};
const original = source ? null : await readVideoArchive(await readFile(file("en")));
for (const [id, frames] of Object.entries({ title: 214, sheet: 294, capture: 326, share: 166 })) {
  const bytes = source
    ? await readFile(join(source, id + ".mp4"))
    : [...original.assets.values()].find(({ asset }) => asset.id === id).bytes;
  clips[id] = register(id, id + ".mp4", "video/mp4", bytes, {
    width: 1280,
    height: 720,
    durationSeconds: frames / fps,
  });
}

const block = (blockId, prototypeId, preset) => ({ blockId, prototypeId, schemaVersion: 1, preset });
const note = (id, markdown) => block(id, "rich_text", { format: "markdown", markdown });
const tip = (markdown) => block("action", "callout", { markdown });
const choice = (id, question, optionsById, correct) =>
  withCapture(block(id, "survey_single_choice", { question, required: true }), {
    questionId: id,
    optionsById,
    optionOrder: Object.keys(optionsById),
    ...(correct && { answerKey: { correctOptionIds: [correct] } }),
    overrides: { reveal: correct ? "OnPageComplete" : "Never" },
  });
const policy = { capture: "Local", reveal: "Never", resubmission: "Multiple" };

// Stable project, scene, block and option IDs keep each language's progress
// separate. Renaming a heading or moving a page does not change its identity.
function project(id, name, locale) {
  const doc = createDocument(name, null, id + "-" + locale);
  const graph = doc.graph;
  graph.issues = graph.issues.filter((issue) => issue.id === graph.rootIssueId);
  graph.edges = [];
  Object.assign(projectData(graph), { width: 1280, height: 720, fps, locale, background: "#0a302a" });
  function add(kind, id, data, parent) {
    graph.issues.push(createIssue(kind, data, "local", id));
    graph.edges.push({ prerequisiteId: id, dependentId: parent });
    return id;
  }
  let index = 0;
  function page(id, name, title, blocks, { recording, cover, reverse, required } = {}) {
    const asset = clips[recording];
    const frames = cover ? fps * 4 : asset ? asset.durationSeconds * fps : 0;
    const scene = add(
      VIDEO_KINDS.scene,
      id,
      {
        ...defaultScene(name, index++, fps),
        durationInFrames: frames,
        sheet: { sheetId: "sheet-" + id, title: { default: title }, revision: 1, blocks },
        layout: { direction: "horizontal", videoFirst: !reverse, videoRatio: 0.59 },
        completionRequirements: required ? ["all-required-captures"] : [],
      },
      graph.rootIssueId,
    );
    const segment = (key, order, kind, opts) => {
      const layer = add(VIDEO_KINDS.layer, id + "-layer-" + key, defaultLayer(key, order), scene);
      add(
        VIDEO_KINDS.segment,
        id + "-" + key,
        {
          ...defaultSegment(kind, fps),
          order: 0,
          name: key,
          durationInFrames: frames,
          x: 0,
          y: 0,
          width: 1280,
          height: 720,
          text: "",
          volume: 0,
          ...opts,
        },
        layer,
      );
    };
    if (asset) segment(recording + "-demo", 0, "video", { asset });
    if (cover) poster(segment, frames);
  }
  async function pack() {
    const docV3 = enableCapture(doc, policy);
    const blob = await encodeVideoArchive(docV3, (asset) => media.get(asset.id));
    return new Uint8Array(await blob.arrayBuffer());
  }
  return { page, pack };
}

// The invitation is drawn by Promeo. Its type, keyframes and orbit layers
// remain editable after downloading the project.
function poster(add, frames) {
  const mint = "#88f5c0",
    paper = "#fbf9ee",
    peach = "#ffad71";
  const motion = (a, b) => ({
    start: { id: "start", frame: 0, value: a, ease: "smooth" },
    end: { id: "end", frame: frames - 1, value: b, ease: "smooth" },
  });
  for (let n = 0; n < 12; n++) {
    const width = 188 + n * 24;
    add("orbit-" + n, n, "shape", {
      shape: "ellipse",
      color: "transparent",
      stroke: mint,
      strokeWidth: 3,
      opacity: 0.86,
      width,
      height: 542,
      x: 968 - width / 2,
      y: 93,
      rotation: 26 - n * 3,
      keyframes: { rotation: motion(26 - n * 3, 114 - n * 6) },
    });
  }
  add("sun", 12, "shape", {
    shape: "ellipse",
    width: 116,
    height: 116,
    x: 853,
    y: 171,
    color: peach,
    keyframes: { x: motion(853, 1005), y: motion(171, 420) },
  });
  function type(id, text, x, y, width, fontSize, color, weight, spacing) {
    add(id, 20, "text", {
      text,
      x,
      y,
      width,
      height: fontSize * 1.5,
      fontSize,
      color,
      fontWeight: weight,
      fontFamily: "system-ui",
      letterSpacing: spacing,
      lineHeight: 1.16,
    });
  }
  type("edition", "OPEN STUDIO    /    01", 76, 72, 620, 27, mint, 620, 4);
  type("line-one", "Studio", 65, 170, 665, 157, paper, 740, -7);
  type("line-two", "Night", 65, 322, 665, 157, paper, 740, -7);
  add("rule", 15, "shape", { shape: "rectangle", width: 512, height: 2, x: 78, y: 570, color: mint });
  type("time", "FRIDAY    /    7 PM", 78, 595, 620, 33, paper, 620, 3);
}

async function build(locale) {
  const t = (en, zh) => (locale === "zh" ? zh : en);
  const rsvp = project(
    "studio-night-invitation",
    t("Studio Night · RSVP", "Studio Night · 选择场次"),
    locale,
  );
  rsvp.page(
    "invite",
    t("Pick a session", "选择场次"),
    t("Join us on Friday", "周五工作室见"),
    [
      note(
        "venue",
        t(
          "Watch the invitation, then pick a time. This is a **practice RSVP**. Your choice stays on this device.",
          "看完邀请动画，选一个时间。这里只有**模拟报名**，选择只保存在本机。",
        ),
      ),
      choice("time-slot", t("Which session works for you?", "你想参加哪一场？"), {
        early: t("Early · 7 PM", "早场 · 19:00"),
        late: t("Late · 9 PM", "晚场 · 21:00"),
      }),
      tip(t("Select **Finish & return** to go back to the tutorial.", "选好后，点**完成并返回**回到教程。")),
    ],
    { cover: true, required: true },
  );
  const invitation = register("invitation-" + locale, "Studio-Night.promeo", PROMEO_MIME, await rsvp.pack());
  const guide = project("promeo-tutorial", t("Your first Promeo project", "第一个 Promeo 工程"), locale);

  guide.page(
    "start",
    t("Play the invitation", "试播邀请函"),
    t("Make an interactive invitation", "做一张能互动的邀请函"),
    [
      tip(t("Press **Play**. After four seconds, choose **Next page**.", "点**播放**，四秒后点**下一页**。")),
      note(
        "intro",
        t(
          "Start with this moving title. Add a page with the event details, then let guests pick a time.",
          "先做一张会动的海报，再配上活动说明，让来宾直接选择场次。",
        ),
      ),
      note(
        "panels",
        t(
          "### Try the two panels\nDrag the divider to resize them. Use the six-dot handle on this page to move it. On a phone, the panels stack.",
          "### 试试分栏\n拖动分隔线调整大小。用页面上的六点把手换位置。手机上两个面板默认上下排列。",
        ),
      ),
      note(
        "resume",
        t(
          "Pause and refresh to return to your last frame in this browser.",
          "暂停后刷新网页，这个浏览器会记住你停在哪一帧。",
        ),
      ),
    ],
    { cover: true },
  );

  guide.page(
    "edit",
    t("Change the title", "改标题"),
    t("Give the event a name", "给活动取个名字"),
    [
      note(
        "where",
        t(
          "Open **Editor** in another tab. Start from **Signal Study**, the sample project.",
          "在新标签页打开 **Editor**，从示例工程 **Signal Study** 开始。",
        ),
      ),
      note(
        "edit",
        t(
          "### 1  Select a clip\nIn the **Typography** layer, click the first text clip, **Signal Study**.\n### 2  Change the words\nFind **Text and subtitles** in the inspector. Replace the text with **Studio Night** and check the canvas.",
          "### 1  选择片段\n在 **Typography** 图层上点第一个文字片段 **Signal Study**。\n### 2  修改文字\n在右侧属性栏找到 **Text and subtitles**，把内容改成 **Studio Night**，查看画布上的变化。",
        ),
      ),
      tip(
        t(
          "To use your own footage, open **Media → Import assets** and drag a clip to the timeline.",
          "需要自己的视频时，打开 **Media → Import assets**，把片段拖到时间轴。",
        ),
      ),
    ],
    { recording: "title" },
  );

  guide.page(
    "pages",
    t("Arrange the page", "编排页面"),
    t("Put the details beside the video", "在视频旁加一页说明"),
    [
      note(
        "scene",
        t(
          "Keep the title scene selected. Each **Scene** can have its own clips and a **Sheet** with text, images or questions.",
          "选中标题所在的场景。每个场景（**Scene**）都能有自己的片段和页面（**Sheet**）。页面里可以放文字、图片和问题。",
        ),
      ),
      note(
        "build",
        t(
          "### Add a Sheet\nChoose **Sheet → + Text**. Enter **Your invitation** as the page title and type **Doors open at 7 PM.**\n### Move the video\nSet **Default layout → Video right**. Compare this page with the previous one.",
          "### 添加页面\n点 **Sheet → + Text**。页面标题填 **Your invitation**，正文写 **Doors open at 7 PM.**\n### 调整布局\n把 **Default layout** 改成 **Video right**。对比上一页，看看两栏的位置。",
        ),
      ),
      note(
        "new",
        t(
          "### Add another page\nChoose **+ Scenes** above the canvas. Add only a Sheet for a full reading page, or only a clip for a full video.",
          "### 如何再加一页\n点画布上方的 **+ Scenes**。只放 Sheet 就是纯阅读页，只放片段就是纯视频页。",
        ),
      ),
      tip(
        t(
          "The Sheet and Capture controls in these clips use Editor UI 0.3.3. The public web editor runs an earlier version.",
          "录像中的 Sheet 和 Capture 使用 Editor UI 0.3.3。官网编辑器版本较早，尚未提供这些控件。",
        ),
      ),
    ],
    { recording: "sheet", reverse: true },
  );

  guide.page(
    "poll",
    t("Add a question", "添加问题"),
    t("Let guests pick a time", "让来宾选择场次"),
    [
      note(
        "steps",
        t(
          "In **Sheet**, expand **Project response settings**, choose **Enable Capture** and add **Single choice**.",
          "在 **Sheet** 中展开 **Project response settings**，选择 **Enable Capture**，再添加 **Single choice**。",
        ),
      ),
      note(
        "question",
        t(
          "### Write the poll\nAsk **Which session works for you?** Rename the options **Early** and **Late**. Leave the correct answer blank for a poll.",
          "### 编写投票\n问题填 **Which session works for you?**，两个选项改为 **Early** 和 **Late**。投票不用勾选正确答案。",
        ),
      ),
      tip(
        t(
          "Use **Local practice** to try it privately. Collecting real RSVPs needs a connected host and a published release.",
          "选 **Local practice** 就能在本机试答。正式收集报名需要接入提交服务并登记发布版本。",
        ),
      ),
    ],
    { recording: "capture" },
  );

  guide.page(
    "practice",
    t("Try the result", "试用成品"),
    t("Try the invitation yourself", "亲手试试邀请函"),
    [
      note(
        "open",
        t(
          "This page has no clip, so the Sheet fills the player. Open the mini project below, play the invitation and select a session. Choose **Finish & return** to come back.",
          "这页没有视频片段，所以页面占满播放区。打开下面的子工程，播放邀请函、选择场次，再点**完成并返回**。",
        ),
      ),
      {
        ...block("rsvp", "promeo", { caption: t("Studio Night · Try the RSVP", "Studio Night · 模拟报名") }),
        metadata: { asset: invitation },
      },
      choice(
        "format",
        t("Which file lets a guest tap a time slot?", "哪种文件能让来宾直接点选场次？"),
        { project: t("A .promeo project", "一个 .promeo 工程"), movie: t("An MP4 video", "一段 MP4 视频") },
        "project",
      ),
      tip(
        t(
          "Select an answer and choose **Next page** to check it. Choose **Continue** to see how to save the file.",
          "选好后点**下一页**核对答案，再点**继续**学习怎么保存。",
        ),
      ),
    ],
    { required: true },
  );

  guide.page(
    "save",
    t("Save and share", "保存与分享"),
    t("Keep the invitation interactive", "把互动一起带走"),
    [
      note(
        "file",
        t(
          "Choose **File → Promeo project (.promeo)** in the editor. Open the saved file in Player and test both the page and the time choices before sharing.",
          "在编辑器中选择 **File → Promeo project (.promeo)**。在 Player 打开保存的文件，检查页面和选项，再分享给来宾。",
        ),
      ),
      note(
        "mp4",
        t(
          "### Need a video instead?\nChoose **Export MP4** for a linear video. The Sheet and its poll only work in the project.",
          "### 如果只需要视频\n点 **Export MP4** 输出连续视频。页面和投票需要用工程文件播放。",
        ),
      ),
      tip(
        t(
          "Save this tutorial with the download button above. You can reopen it offline in a compatible Promeo Player.",
          "用网页顶部的下载按钮保存本教程，即可在兼容的 Promeo Player 中离线重看。",
        ),
      ),
    ],
    { recording: "share" },
  );

  const bytes = await guide.pack();
  const check = await readVideoArchive(bytes);
  assert.equal(check.document.schemaVersion, 3);
  assert.equal(scenes(check.document.graph).length, 6);
  assert.equal(check.assets.size, 5);
  assert.equal(projectData(check.document.graph).locale, locale);
  for (const { asset, bytes } of check.assets.values()) assert.equal(asset.sha256, hash(bytes));
  await writeFile(file(locale), bytes);
  console.log(locale, check.metadata.timeline, check.metadata.assets, bytes.length);
}

await build("en");
await build("zh");
