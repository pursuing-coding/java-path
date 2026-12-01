import { checkFoundationSyntax, gradeJavaLesson, matchesOutput } from "./submission-grading.js";
import { runTeachingPreview } from "./teaching-preview.js";
import { attachEditorCaret } from "./editor-caret.js";
import { createDraftStore } from "./drafts.js";
import { buildTaskManagerZip, download, zipFiles } from "./downloads.js";
import { highlightJava } from "./java-highlight.js";

const courseGroups = window.COURSE_GROUPS || [];
const answerCode =
  'public class Main {\n' +
  '    public static void main(String[] args) {\n' +
  '        System.out.println("Hello, Java!");\n' +
  '    }\n' +
  '}\n';

const starterCode =
  'public class Main {\n' +
  '    public static void main(String[] args) {\n' +
  '        // 在这里写一行输出代码\n' +
  '    }\n' +
  '}\n';

const totalLessons = courseGroups.reduce((sum, group) => sum + group.lessons.length, 0);

const defaultLessonContent = {
  id: "hello-java",
  title: "你好 Java (Hello World)",
  subtitle: "输出第一句话",
  intro: [
    "Java 是一门适合长期学习的编程语言，常用于后端服务、企业系统、安卓生态、数据处理和大型工程。",
    "这一关只解决一个问题：把代码写进编辑器，运行后在控制台看到一行输出。"
  ],
  syntax: [
    "`public class Main` 定义一个叫 Main 的类，可以先理解成程序盒子。",
    "`public static void main(String[] args)` 是程序入口，Java 会从这里开始执行。",
    "`System.out.println()` 会在控制台打印一行文字。",
    "双引号里的内容是字符串，分号表示这句代码结束。"
  ],
  exampleCode:
    'public class Main {\n' +
    '    public static void main(String[] args) {\n' +
    '        System.out.println("Hello, Java!");\n' +
    '        System.out.println(2026);\n' +
    '    }\n' +
    '}',
  task: "在右侧编辑器中写一行输出语句，让控制台显示一句你自己的话。",
  starterCode,
  answerCode,
  checks: [
    "代码包含 System.out.println(...)。",
    "println 的括号里有一段双引号包起来的文字。",
    "语句末尾写了英文分号。"
  ],
  commonMistakes: [
    "中文引号和中文分号会导致语法错误。",
    "String、System、Main 的大小写不能随意改。",
    "少写右括号或右大括号时，错误位置可能显示在下一行。"
  ],
  sources: [
    { title: "Dev.java: Getting Started with Java", url: "https://dev.java/learn/getting-started" },
    { title: "Dev.java: Single-File Source-Code Programs", url: "https://dev.java/learn/single-file-program/" },
    { title: "Oracle JDK Documentation", url: "https://docs.oracle.com/en/java/javase/26/" }
  ]
};

const levelList = document.querySelector("#levelList");
const lessonArticle = document.querySelector("#lessonArticle");
const lessonColumn = document.querySelector(".lesson-column");
const practiceColumn = document.querySelector(".practice-column");
const codeEditor = document.querySelector("#codeEditor");
const updateEditorCaret = attachEditorCaret(codeEditor);
const editorModeLabel = document.querySelector("#editorModeLabel");
const focusModeLabel = document.querySelector("#focusModeLabel");
const editorLines = document.querySelector("#editorLines");
const editorHighlight = document.querySelector("#editorHighlight");
const stdinInput = document.querySelector("#stdinInput");
const consoleOutput = document.querySelector("#consoleOutput");
const runMeta = document.querySelector("#runMeta");
const themeToggle = document.querySelector("#themeToggle");
const themeColorMeta = document.querySelector("#themeColor");
const progressBar = document.querySelector("#progressBar");
const progressPercent = document.querySelector("#progressPercent");
const progressText = document.querySelector("#progressText");
const resetProgress = document.querySelector("#resetProgress");
const answerDrawer = document.querySelector("#answerDrawer");
const answerContent = document.querySelector("#answerContent");
const showAnswer = document.querySelector("#showAnswer");
const closeAnswer = document.querySelector("#closeAnswer");
const focusModal = document.querySelector("#focusModal");
const focusStdinInput = document.querySelector("#focusStdinInput");
const focusOutput = document.querySelector("#focusOutput");
const focusRunMeta = document.querySelector("#focusRunMeta");
const openFocusButton = document.querySelector("#focusCode");
const closeFocusButton = document.querySelector("#closeFocus");
const focusRunButton = document.querySelector("#focusRun");
const runButton = document.querySelector("#runCode");
const submitButton = document.querySelector("#submitTask");
const locateButton = document.querySelector("#locateError");
const focusLocateButton = document.querySelector("#focusLocateError");
const nextLessonButton = document.querySelector("#nextLesson");
const catalogToggle = document.querySelector("#catalogToggle");
const studyGrid = document.querySelector("#studyGrid");
const stackedLayout = matchMedia("(max-width: 860px)");
const resetStorageKey = "java-path-reset-v2";
const progressStorageKey = "java-path-progress-v1";
const legacyProgressStorageKey = "java-master-completed";
const themeStorageKey = "java-path-theme";
const legacyThemeStorageKey = "java-master-theme";
const sharedThemeStorageKey = "pursuing-coding.theme";
const lastLessonStorageKey = "java-path-last-lesson";
const judge0Endpoint = "https://ce.judge0.com/submissions?base64_encoded=true&wait=true";
const javaJudge0LanguageId = 91;
const maxDraftLength = 20_000;
const usesLocalRunner = ["localhost", "127.0.0.1"].includes(window.location.hostname);
function readResetId() {
  try {
    return localStorage.getItem(resetStorageKey) ?? "";
  } catch {
    return null;
  }
}

let progressResetId = readResetId() ?? "";
let completedLessons = 0;
let currentLessonIndex = 0;
const pendingRuns = new Map();
let focusHasRun = false;

function normalizeCompletedCount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(totalLessons, Math.floor(numeric)));
}

function readStoredProgress() {
  try {
    const raw = localStorage.getItem(progressStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if ((parsed.resetId ?? "") !== progressResetId) return 0;
      if (Array.isArray(parsed.completedLessonIds)) {
        const completedIds = new Set(parsed.completedLessonIds.map(String));
        const lessons = getLessonContents();
        let completedCount = 0;

        while (completedCount < lessons.length && completedIds.has(lessons[completedCount]?.id)) {
          completedCount += 1;
        }

        return completedCount;
      }

      const value = Number(parsed.completedLessons);
      if (Number.isFinite(value)) return normalizeCompletedCount(value);
    }

    if (progressResetId) return 0;
    const legacyValue = Number(localStorage.getItem(legacyProgressStorageKey) || 0);
    return Number.isFinite(legacyValue) ? normalizeCompletedCount(legacyValue) : 0;
  } catch {
    return 0;
  }
}

function readStoredTheme() {
  try {
    return (
      localStorage.getItem(sharedThemeStorageKey) ||
      localStorage.getItem(themeStorageKey) ||
      localStorage.getItem(legacyThemeStorageKey) ||
      "light"
    );
  } catch {
    return "light";
  }
}

const lessonContents = courseGroups.flatMap((group, groupIndex) => {
  const authored = window["LESSON_CONTENT_LEVEL" + (groupIndex + 1)] || [];
  return group.lessons.map((_, index) => authored[index]);
});

const draftFeedback = document.querySelector("#draftFeedback");
const draftStatus = document.querySelector("#draftStatus");
const downloadDrafts = document.querySelector("#downloadDrafts");
const draftStore = createDraftStore(lessonContents.filter(Boolean), progressResetId, () => {
  renderDraftFeedback();
  updateResetButtonState();
});

function getLessonContents() {
  return lessonContents;
}

function getCurrentLesson() {
  return lessonContents[currentLessonIndex] || createPlaceholderLesson(currentLessonIndex);
}

function createPlaceholderLesson(index) {
  const flatLessons = courseGroups.flatMap((group) => group.lessons);
  const lesson = flatLessons[index] || flatLessons[0];
  return {
    id: `lesson-${index + 1}`,
    title: lesson.title,
    subtitle: lesson.subtitle,
    intro: [
      "当前课程资源没有正确加载。请刷新页面；如果仍然出现这一页，说明课程脚本没有随页面一起发布。"
    ],
    syntax: ["刷新页面后，系统会重新加载对应关卡的讲解、示例、任务和官方资料。"],
    exampleCode: "",
    task: "刷新页面后继续当前关卡。",
    starterCode,
    answerCode,
    checks: ["代码可以运行。", "输出符合本关任务。"],
    commonMistakes: ["先保证程序结构完整，再逐步补业务逻辑。"],
    sources: defaultLessonContent.sources
  };
}

function isLessonLocked(index) {
  return usesLocalRunner && index > completedLessons;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function inlineCode(value) {
  return escapeHtml(value).replace(/`([^`]+)`/g, '<span class="code-pill">$1</span>');
}

function safeExternalUrl(value) {
  try {
    const url = new URL(String(value), window.location.href);
    return url.protocol === "https:" ? escapeHtml(url.href) : "#";
  } catch {
    return "#";
  }
}

function renderLevels() {
  let lessonNumber = 0;
  levelList.innerHTML = courseGroups
    .map(
      (group) => `
        <section class="level-group">
          <div class="level-group-title">${escapeHtml(group.title)}</div>
          ${group.lessons
            .map((lesson) => {
              lessonNumber += 1;
              const itemIndex = lessonNumber - 1;
              const isCurrent = itemIndex === currentLessonIndex;
              const isCompleted = itemIndex < completedLessons;
              const isLocked = isLessonLocked(itemIndex);
              const status = isCurrent ? "当前" : isCompleted ? "完成" : isLocked ? "锁定" : usesLocalRunner ? "解锁" : "可阅读";
              const statusClass = isCurrent ? "is-current" : isCompleted ? "is-done" : isLocked ? "is-locked" : "is-waiting";
              const statusTitle = isLocked ? "完成前一关后解锁" : isCompleted ? "已完成" : isCurrent ? "当前关卡" : usesLocalRunner ? "已解锁" : "可阅读";
              const ariaLabel = `${lessonNumber}. ${lesson.title}，${statusTitle}`;
              return `
                <button class="level-item ${isCurrent ? "is-active" : ""} ${isCompleted ? "is-completed" : ""} ${isLocked ? "is-locked" : ""}" type="button" data-lesson-index="${itemIndex}" title="${escapeHtml(statusTitle)}" aria-label="${escapeHtml(ariaLabel)}" ${isLocked ? 'disabled aria-disabled="true"' : 'aria-disabled="false"'}>
                  <span class="lesson-index">${String(lessonNumber).padStart(2, "0")}</span>
                  <span class="level-copy">
                    <strong>${escapeHtml(lesson.title)}</strong>
                    <span class="level-subtitle">${escapeHtml(lesson.subtitle)}</span>
                  </span>
                  <span class="lesson-status ${statusClass}">${status}</span>
                </button>
              `;
            })
            .join("")}
        </section>
      `
    )
    .join("");
}

function renderLessonContent(lesson, displayIndex = currentLessonIndex) {
  const paragraphs = (lesson.intro || []).map((text) => `<p>${inlineCode(text)}</p>`).join("");
  const syntax = (lesson.syntax || []).map((text) => `<li>${inlineCode(text)}</li>`).join("");
  const example = lesson.exampleCode
    ? `<h3>示例</h3><div class="example-box"><pre><code>${escapeHtml(lesson.exampleCode)}</code></pre></div>`
    : "";
  const mistakes = (lesson.commonMistakes || []).length
    ? `<h3>常见错误</h3><ul>${lesson.commonMistakes.map((text) => `<li>${inlineCode(text)}</li>`).join("")}</ul>`
    : "";
  const checks = (lesson.checks || []).map((text) => "<li>" + inlineCode(text) + "</li>").join("");
  const taskChecks = checks ? '<details class="task-checks"><summary>本关检查项</summary><ul>' + checks + "</ul></details>" : "";
  const runInstruction = getRunInstruction(lesson);
  const samples = lesson.runCases ?? [];
  const primary = samples[0];
  const sampleSection = primary ? `
    <details class="task-checks">
      <summary>样例与提示</summary>
      ${primary.stdin ? `<h4>输入</h4><div class="example-box"><pre><code>${escapeHtml(primary.stdin)}</code></pre></div>` : ""}
      <h4>输出示例</h4>
      <div class="example-box"><pre><code>${escapeHtml(primary.expectedOutput)}</code></pre></div>
      <p>${inlineCode(lesson.practiceHint)}</p>
    </details>` : "";
  const runMode = runInstruction ? "在本机项目中练习"
    : usesLocalRunner && samples.length ? "本机 JDK · " + samples.length + " 组用例"
    : usesLocalRunner ? "本机 JDK · 编译检查"
    : samples.length ? "浏览器云端 JDK 17 · " + samples.length + " 组用例"
    : "浏览器云端 JDK 17 · 编译检查";
  const project = displayIndex === 23 || lesson.id === "level13-4-local-task-manager"
    ? `<details class="task-checks project-entry" id="projectEntry"${usesLocalRunner && completedLessons < 24 ? " hidden" : ""}>
        <summary>下载本地任务管理器</summary>
        <p>用 JDK 25 运行样例，新增任务并重开确认数据仍在。跑过测试后，自己加一个「只列待办」命令。</p>
        <button class="soft-button" id="downloadProject" type="button">下载项目 ZIP</button>
        <span id="projectStatus" role="status"></span>
      </details>` : "";
  const download = `
    <details class="task-checks">
      <summary>本机运行与源文件</summary>
      ${!usesLocalRunner && !runInstruction ? '<p>当前页面默认通过云端 Judge0 JDK 17 运行并验证代码（离线时自动降级为教学预览）；如需离线本机运行，可在课程目录执行 <code>npm start</code>。</p>' : ""}
      ${runInstruction ? "" : '<p>保存为 <code>Main.java</code>，在源码所在的目录执行 <code>java Main.java</code>。</p>'}
      <button class="soft-button" id="downloadLessonCode" type="button">${runInstruction ? "下载练习片段" : "下载 Main.java"}</button>
    </details>`;
  const sampleFile = lesson.sampleFile
    ? '<details class="task-checks"><summary>' + escapeHtml(lesson.sampleFile.name) + ' 样例</summary><div class="example-box"><pre><code>' + escapeHtml(lesson.sampleFile.contents) + "</code></pre></div></details>"
    : "";
  const sources = (lesson.sources || []).length
    ? `<div class="source-box"><strong>官方资料：</strong>${lesson.sources
        .map((source) => `<a href="${safeExternalUrl(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a>`)
        .join("")}</div>`
    : "";

  lessonArticle.innerHTML = `
    <h1 tabindex="-1">${displayIndex + 1}. ${escapeHtml(lesson.title)}</h1>
    <h2>${escapeHtml(lesson.subtitle)}</h2>
    <div class="task-box">
      <span class="task-label">任务</span>
      <p>${inlineCode(lesson.task || "")}</p>
      <p class="lesson-run-mode">${escapeHtml(runMode)}</p>
      <button class="link-button" id="goToEditor" type="button">跳到编辑区</button>
    </div>
    ${runInstruction ? "<p>" + inlineCode(runInstruction) + "</p>" : ""}
    ${sampleFile}
    ${sampleSection}
    ${project}
    ${download}
    ${taskChecks}
    ${paragraphs}
    <h3>语法拆解</h3>
    <ul>${syntax}</ul>
    ${example}
    ${lesson.extra ? `<details class="task-checks"><summary>拓展阅读</summary><p>${inlineCode(lesson.extra)}</p></details>` : ""}
    ${mistakes}
    ${sources}
  `;
}

function renderAnswerContent(lesson) {
  answerContent.innerHTML = `
    <p>${inlineCode((lesson.checks || [])[0] || "参考下面的写法完成当前任务。")}</p>
    <pre><code>${escapeHtml(lesson.answerCode || answerCode)}</code></pre>
    ${(lesson.checks || [])
      .slice(1)
      .map((check) => `<p>${inlineCode(check)}</p>`)
      .join("")}
  `;
}

function updateLineNumbers(textarea, lineNode) {
  if (!lineNode) return;
  const lines = Math.max(1, textarea.value.split("\n").length);
  lineNode.textContent = Array.from({ length: lines }, (_, index) => String(index + 1)).join("\n");
}

function updateEditorHighlight(textarea, highlightNode = editorHighlight) {
  if (!highlightNode) return;
  const code = textarea.value || "";
  highlightNode.innerHTML = `${highlightJava(code)}${code.endsWith("\n") ? " " : ""}`;
}

function syncLineScroll(textarea, lineNode, highlightNode = editorHighlight) {
  const height = textarea.clientHeight;
  if (lineNode) {
    if (height && lineNode.offsetHeight !== height) lineNode.style.height = height + "px";
    lineNode.scrollTop = textarea.scrollTop;
  }
  if (highlightNode) {
    highlightNode.scrollTop = textarea.scrollTop;
    highlightNode.scrollLeft = textarea.scrollLeft;
  }
}

function syncEditorChrome(textarea, lineNode) {
  updateLineNumbers(textarea, lineNode);
  updateEditorHighlight(textarea);
  syncLineScroll(textarea, lineNode);
  updateEditorCaret();
}

function syncAnswerDrawerBounds() {
  if (!lessonColumn || !practiceColumn) return;

  const lessonRect = lessonColumn.getBoundingClientRect();
  const practiceRect = practiceColumn.getBoundingClientRect();
  const left = Math.max(12, document.querySelector(".study-grid").getBoundingClientRect().left);
  const safeRight = Math.min(lessonRect.right, practiceRect.left - 8);
  const right = Math.max(0, window.innerWidth - safeRight);

  document.documentElement.style.setProperty("--answer-drawer-left", `${left}px`);
  document.documentElement.style.setProperty("--answer-drawer-right", `${right}px`);
}

function renderDraftFeedback() {
  const { message } = draftStore.status(getCurrentLesson(), codeEditor.value);
  draftFeedback.hidden = !message;
  if (draftStatus.textContent !== message) draftStatus.textContent = message;
}

function saveCurrentDraft() {
  if (!syncProgressReset()) return;
  draftStore.update(getCurrentLesson(), codeEditor.value.slice(0, maxDraftLength));
  updateResetButtonState();
}

function setNextLessonAction(index) {
  const lessons = getLessonContents();
  const lesson = lessons[index];
  const canOpen = Boolean(lesson) && !isLessonLocked(index);

  nextLessonButton.hidden = !canOpen;
  nextLessonButton.disabled = !canOpen;
  nextLessonButton.dataset.lessonIndex = canOpen ? String(index) : "";
  nextLessonButton.setAttribute("aria-hidden", canOpen ? "false" : "true");

  if (canOpen) {
    nextLessonButton.setAttribute("aria-label", `进入第 ${index + 1} 关：${lesson.title}`);
    nextLessonButton.title = `进入第 ${index + 1} 关`;
  } else {
    nextLessonButton.removeAttribute("aria-label");
    nextLessonButton.title = "";
  }
}

function setCatalog(open) {
  catalogToggle.setAttribute("aria-expanded", String(open));
  studyGrid.classList.toggle("catalog-open", open);
}

function showCurrentTask() {
  const heading = lessonArticle.querySelector("h1");
  heading?.scrollIntoView({ block: "start" });
  heading?.focus({ preventScroll: true });
}

function hideNextLessonAction() {
  setNextLessonAction(-1);
}

function loadLesson(index) {
  if (isLessonLocked(index) || !syncProgressReset()) return;
  if (focusModal.matches(":modal")) closeFocusEditor();
  draftStore.retry();
  cancelRun(consoleOutput);
  cancelRun(focusOutput);

  currentLessonIndex = index;
  const lesson = getCurrentLesson();
  renderLevels();
  renderLessonContent(lesson, index);
  renderAnswerContent(lesson);
  const source = draftStore.load(lesson);
  if (codeEditor.value !== source) codeEditor.value = source;
  codeEditor.scrollTop = 0;
  codeEditor.scrollLeft = 0;
  lessonColumn.scrollTop = 0;
  practiceColumn.scrollTop = 0;
  try {
    localStorage.setItem(lastLessonStorageKey, lesson.id);
  } catch {}
  const mode = getRunInstruction(lesson) ? "本地练习" : "Main.java";
  editorModeLabel.textContent = mode;
  focusModeLabel.textContent = mode;
  stdinInput.value = lesson.runCases?.[0]?.stdin ?? "";
  syncEditorChrome(codeEditor, editorLines);
  consoleOutput.textContent = `Loaded: ${index + 1}. ${lesson.title}`;
  runMeta.textContent = source !== lesson.starterCode ? "草稿已恢复" : "等待运行";
  renderDraftFeedback();
  runMeta.className = "run-meta";
  setRunFeedback(consoleOutput);
  setAnswerDrawer(false);
  if (usesLocalRunner) hideNextLessonAction();
  else setNextLessonAction(index + 1);
  syncAnswerDrawerBounds();
}

function setProgress(nextCompletedLessons) {
  const completedCount = normalizeCompletedCount(nextCompletedLessons);
  const percent = totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
  progressText.textContent = `${completedCount}/${totalLessons} 关`;
  progressPercent.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;
  updateResetButtonState(completedCount);
}

function updateResetButtonState(nextCompletedLessons = completedLessons) {
  const canReset = normalizeCompletedCount(nextCompletedLessons) > 0 || draftStore.hasDrafts();
  resetProgress.disabled = !canReset;
  resetProgress.setAttribute("aria-disabled", canReset ? "false" : "true");
}

function saveProgress(nextCompleted) {
  completedLessons = normalizeCompletedCount(nextCompleted);
  const completedLessonIds = getLessonContents()
    .slice(0, completedLessons)
    .map((lesson) => lesson?.id)
    .filter(Boolean);

  try {
    localStorage.setItem(progressStorageKey, JSON.stringify({
      completedLessons,
      completedLessonIds,
      resetId: progressResetId,
      updatedAt: new Date().toISOString()
    }));
    localStorage.removeItem(legacyProgressStorageKey);
  } catch {
    // Progress still works in the current tab without persistent storage.
  }
  setProgress(completedLessons);
}

function syncProgressReset() {
  const resetId = readResetId();
  if (resetId === null || resetId === progressResetId) return true;
  progressResetId = resetId;
  draftStore.changeEpoch(resetId);
  completedLessons = readStoredProgress();
  setProgress(completedLessons);
  loadLesson(0);
  return false;
}

function syncStoredChanges(event) {
  if (
    event.key === sharedThemeStorageKey ||
    event.key === themeStorageKey ||
    event.key === legacyThemeStorageKey ||
    event.key === null
  ) {
    setTheme(readStoredTheme(), { persist: false });
    syncAnswerDrawerBounds();
  }
  if (![null, resetStorageKey, progressStorageKey, draftStore.sharedKey].includes(event.key) ||
      !syncProgressReset()) return;
  if (event.key === progressStorageKey || event.key === null) {
    completedLessons = readStoredProgress();
    if (isLessonLocked(currentLessonIndex)) loadLesson(0);
    setProgress(completedLessons);
    renderLevels();
  }
  renderDraftFeedback();
  updateResetButtonState();
}

function setAnswerDrawer(open) {
  if (open) syncAnswerDrawerBounds();
  answerDrawer.classList.toggle("is-open", open);
  answerDrawer.inert = !open;
  answerDrawer.setAttribute("aria-hidden", open ? "false" : "true");
  showAnswer.classList.toggle("is-active", open);
  showAnswer.setAttribute("aria-pressed", open ? "true" : "false");
  showAnswer.innerHTML = open
    ? '<span class="button-glyph">×</span> 隐藏答案'
    : '<span class="button-glyph">?</span> 查看答案';
}

function setTheme(theme, { persist = true } = {}) {
  theme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", theme === "dark" ? "#101214" : "#f7f2e9");
  }
  if (persist) {
    try {
      localStorage.setItem(sharedThemeStorageKey, theme);
      localStorage.setItem(themeStorageKey, theme);
      localStorage.removeItem(legacyThemeStorageKey);
    } catch {
      // The current tab still supports both themes.
    }
  }
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeToggle.innerHTML = `<span class="button-glyph">${theme === "dark" ? "☀" : "☾"}</span>`;
}

function toggleLineComments(textarea) {
  const value = textarea.value;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const blockEndSearch = end > start && value[end - 1] === "\n" ? end - 1 : end;
  const nextNewline = value.indexOf("\n", blockEndSearch);
  const blockEnd = nextNewline === -1 ? value.length : nextNewline;
  const block = value.slice(lineStart, blockEnd);
  const lines = block.split("\n");
  const nonEmpty = lines.filter((line) => line.trim().length > 0);
  const shouldUncomment = nonEmpty.length > 0 && nonEmpty.every((line) => /^\s*\/\//.test(line));

  const nextLines = lines.map((line) => {
    if (!line.trim()) return line;
    if (shouldUncomment) return line.replace(/^(\s*)\/\/\s?/, "$1");
    return line.replace(/^(\s*)/, "$1// ");
  });
  const replacement = nextLines.join("\n");
  textarea.setRangeText(replacement, lineStart, blockEnd, "select");
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function replaceSelection(textarea, value) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  if (document.execCommand("insertText", false, value)) return;
  textarea.setRangeText(value, start, end, "end");
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function autoIndentLine(textarea) {
  const start = textarea.selectionStart;
  const value = textarea.value;
  const lineStart = start === 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
  const currentLine = value.slice(lineStart, start);
  const baseIndent = currentLine.match(/^\s*/)?.[0] || "";
  const extraIndent = currentLine.trimEnd().endsWith("{") ? "    " : "";
  replaceSelection(textarea, `\n${baseIndent}${extraIndent}`);
}

function bindEditorShortcuts(textarea, runAction) {
  textarea.addEventListener("keydown", (event) => {
    if (event.isComposing || event.keyCode === 229) return;

    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      runAction();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && (event.key === "/" || event.code === "Slash")) {
      event.preventDefault();
      toggleLineComments(textarea);
      return;
    }

    if (event.key === "Enter" && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      autoIndentLine(textarea);
    }
  });
}

function bindEditorChrome(textarea, lineNode) {
  syncEditorChrome(textarea, lineNode);
  textarea.addEventListener("input", () => syncEditorChrome(textarea, lineNode));
  textarea.addEventListener("scroll", () => syncLineScroll(textarea, lineNode));
  new ResizeObserver(() => {
    syncLineScroll(textarea, lineNode);
    updateEditorCaret();
  }).observe(textarea);
}

function getRunInstruction(lesson) {
  if (lesson.runInstruction) return lesson.runInstruction;
  if (!/\bpublic\s+class\s+Main\b/.test(lesson.answerCode || "")) {
    return "请在本地项目或终端使用本关对应工具运行。这里可以提交片段并检查是否满足任务要求。";
  }
  return "";
}

function cancelRun(outputNode) {
  const pending = pendingRuns.get(outputNode);
  if (pending) {
    pending.abort();
    setPendingRun(outputNode, null);
  }
}

function setPendingRun(outputNode, controller) {
  const isNormal = outputNode === consoleOutput;
  const button = isNormal ? runButton : focusRunButton;
  if (controller) pendingRuns.set(outputNode, controller);
  else pendingRuns.delete(outputNode);
  button.querySelector(".run-label").textContent = controller ? "停止" : isNormal ? "运行代码" : "运行";
  button.querySelector(".button-glyph").textContent = controller ? "■" : "▶";
  if (isNormal) submitButton.disabled = !!controller;
}

function setRunFeedback(outputNode, stderr = "") {
  const button = outputNode === consoleOutput ? locateButton : focusLocateButton;
  const line = Number(/(?:^|\n)[^\n]*\bMain\.java:(\d+)(?::\d+)?:/.exec(stderr)?.[1]);
  button.hidden = !Number.isInteger(line) || line < 1;
  button.dataset.line = button.hidden ? "" : String(line);
  if (!button.hidden) button.textContent = "定位第 " + line + " 行";
}

function locateCompilerError(button) {
  const line = Number(button.dataset.line);
  const lines = codeEditor.value.split("\n");
  if (line < 1 || line > lines.length) return;
  const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
  codeEditor.scrollIntoView({ block: "nearest" });
  codeEditor.focus({ preventScroll: true });
  codeEditor.setSelectionRange(start, start + lines[line - 1].length);
  const lineHeight = parseFloat(getComputedStyle(codeEditor).lineHeight);
  codeEditor.scrollTop = Math.max(0, (line - 1) * lineHeight - codeEditor.clientHeight / 2);
  syncLineScroll(codeEditor, editorLines);
}

function diagnoseJavaError(stderr = "") {
  if (!stderr) return "";
  if (/';'\s*expected/i.test(stderr)) {
    return "提示：某一行末尾可能缺少英文分号 `;`，或误用了中文分号 `；`。";
  }
  if (/cannot find symbol/i.test(stderr)) {
    return "提示：找不到变量、方法或类名，请检查拼写、大小写（如 `System`/`String`）或是否忘记声明。";
  }
  if (/unclosed string literal/i.test(stderr)) {
    return "提示：字符串双引号未成对闭合，或误用了中文引号。";
  }
  if (/reached end of file while parsing|'\}'\s*expected|'\)'\s*expected/i.test(stderr)) {
    return "提示：花括号 `{ }` 或小括号 `( )` 未成对闭合。";
  }
  if (/incompatible types/i.test(stderr)) {
    return "提示：赋值或返回值的类型不匹配，请检查变量声明类型。";
  }
  if (/is public, should be declared in a file named/i.test(stderr)) {
    return "提示：主类声明请保持为 `public class Main`。";
  }
  if (/ArrayIndexOutOfBoundsException|StringIndexOutOfBoundsException/i.test(stderr)) {
    return "提示：数组或字符串下标越界，请检查索引是否大于等于 length。";
  }
  if (/NullPointerException/i.test(stderr)) {
    return "提示：尝试在 `null` 引用上调用方法或访问属性，请先判空或初始化。";
  }
  if (/NoSuchElementException|InputMismatchException/i.test(stderr)) {
    return "提示：`Scanner` 读取到的标准输入不足或类型不匹配，请检查 stdin 输入框内容。";
  }
  return "";
}

function appendJavaErrorHint(stderr = "") {
  if (!stderr || stderr.includes("提示：")) return stderr;
  const hint = diagnoseJavaError(stderr);
  return hint ? `${stderr.trimEnd()}\n\n${hint}` : stderr;
}

function encodeBase64Utf8(text = "") {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(base64) {
  if (!base64) return "";
  const binary = atob(base64.replace(/\s+/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function executeJavaOnJudge0({ code, stdin = "" }, signal) {
  const response = await fetch(judge0Endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_code: encodeBase64Utf8(code || ""),
      language_id: javaJudge0LanguageId,
      stdin: encodeBase64Utf8(stdin || "")
    }),
    signal
  });

  if (response.status === 429) {
    const err = new Error("云端 Java 服务请求过于频繁（HTTP 429），请稍后再试。");
    err.isRateLimit = true;
    throw err;
  }
  if (!response.ok) {
    throw new Error(`云端 Java 服务返回错误（HTTP ${response.status}）。`);
  }

  const data = await response.json();
  const statusId = data?.status?.id;
  const durationMs = Math.round((Number(data?.time) || 0) * 1000);
  const stdout = decodeBase64Utf8(data?.stdout);
  const stderr = decodeBase64Utf8(data?.stderr);
  const compileOutput = decodeBase64Utf8(data?.compile_output);
  const message = decodeBase64Utf8(data?.message);

  if (statusId === 3) {
    return { status: "success", stdout, stderr, durationMs };
  }
  if (statusId === 5) {
    return {
      status: "timeout",
      stdout,
      stderr: "程序运行超时（云端单次执行时间限制），请检查是否存在死循环。",
      durationMs
    };
  }
  const combinedError = [compileOutput, stderr, message].filter(Boolean).join("\n").trim();
  return {
    status: "compile-or-runtime-error",
    stdout,
    stderr: appendJavaErrorHint(combinedError || `运行失败（${data?.status?.description || "Unknown Error"}）。`),
    durationMs
  };
}

function renderRunResult(result, outputNode, metaNode) {
  const stderrWithHint =
    result.status === "compile-or-runtime-error" ? appendJavaErrorHint(result.stderr || "") : result.stderr;
  const output = [result.stdout, stderrWithHint].filter(Boolean).join("\n");

  setRunFeedback(outputNode, result.status === "compile-or-runtime-error" ? stderrWithHint : "");
  outputNode.textContent = output || "程序运行完成，但没有输出。";
  metaNode.textContent = `${result.status} · ${result.durationMs || 0}ms`;
  metaNode.className =
    result.status === "success"
      ? `${metaNode === runMeta ? "run-meta " : ""}status-success`
      : result.status === "learning-preview" ||
          result.status === "preview-limited" ||
          result.status === "local-exercise"
        ? `${metaNode === runMeta ? "run-meta " : ""}status-warn`
        : `${metaNode === runMeta ? "run-meta " : ""}status-error`;
}

async function requestJava(payload, signal) {
  if (!usesLocalRunner) {
    return executeJavaOnJudge0(payload, signal);
  }
  const response = await fetch("api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal
  });
  const result = await response.json();
  if (typeof result?.status !== "string") throw new Error("未收到有效的运行结果。");
  return result;
}

async function runCode(sourceEditor = codeEditor, outputNode = consoleOutput, metaNode = runMeta, inputNode = stdinInput) {
  if (!syncProgressReset()) return;
  if (pendingRuns.has(outputNode)) {
    cancelRun(outputNode);
    outputNode.textContent = "运行已停止。";
    metaNode.textContent = "已停止";
    return;
  }
  setRunFeedback(outputNode);
  const runInstruction = getRunInstruction(getCurrentLesson());
  if (runInstruction) {
    renderRunResult({ status: "local-exercise", stderr: runInstruction }, outputNode, metaNode);
    return;
  }

  const code = sourceEditor.value;
  const stdin = inputNode.value;
  outputNode.textContent = usesLocalRunner ? "正在运行 Java 代码..." : "正在云端编译并运行 Java (JDK 17)...";
  metaNode.textContent = "运行中";
  metaNode.className = metaNode === runMeta ? "run-meta" : "";

  const controller = new AbortController();
  setPendingRun(outputNode, controller);
  const timeout = setTimeout(() => controller.abort(), usesLocalRunner ? 20_000 : 40_000);
  let result;
  try {
    result = await requestJava({ code, stdin }, controller.signal);
  } catch (error) {
    if (pendingRuns.get(outputNode) !== controller) return;
    if (controller.signal.aborted) {
      result = { status: "timeout", stderr: usesLocalRunner ? "本地运行请求超时，请稍后重试。" : "云端 Java 运行超时，请稍后重试。" };
    } else if (error?.isRateLimit) {
      result = { status: "run-error", stderr: error.message };
    } else {
      try {
        const preview = runTeachingPreview(code);
        result = !usesLocalRunner && preview.status === "preview-limited"
          ? { status: "run-error", stderr: "无法连接云端 Java 服务，请检查网络或稍后重试。" }
          : preview;
      } catch {
        result = {
          status: "run-error",
          stderr: usesLocalRunner ? "无法连接本地 JDK，教学预览也未能完成。" : "无法连接云端 Java 服务，请检查网络或稍后重试。"
        };
      }
    }
  } finally {
    clearTimeout(timeout);
  }

  if (pendingRuns.get(outputNode) === controller) {
    setPendingRun(outputNode, null);
    if (sourceEditor.value !== code || inputNode.value !== stdin) {
      outputNode.textContent = "代码或输入已修改，请重新运行。";
      metaNode.textContent = "等待运行";
      metaNode.className = metaNode === runMeta ? "run-meta" : "";
      return;
    }
    renderRunResult(result, outputNode, metaNode);
  }
}

async function verifySubmission(lesson, code, signal) {
  const cases = lesson.runCases ?? [];
  const runnerLabel = usesLocalRunner ? "本机" : "云端 JDK 17";
  if (!cases.length) {
    return { result: await requestJava({ code, compileOnly: true }, signal), kind: runnerLabel + "编译" };
  }
  for (const sample of cases) {
    const result = await requestJava({ code, stdin: sample.stdin }, signal);
    if (result.status !== "success") return { result, kind: sample.label };
    const stdout = (result.stdout ?? "").replaceAll("\r\n", "\n").trim();
    if (!matchesOutput(stdout, sample)) {
      return {
        result: {
          status: "output-mismatch",
          stderr: sample.label + "\n输入：\n" + (sample.stdin || "（无）") +
            (sample.outputPattern ? "\n输出示例：\n" : "\n预期输出：\n") + sample.expectedOutput + "\n实际输出：\n" + (stdout || "（无）")
        },
        kind: sample.label
      };
    }
  }
  return { result: { status: "success" }, kind: cases.length + " 组" + runnerLabel + "运行用例" };
}

async function submitTask() {
  if (!syncProgressReset()) return;
  cancelRun(consoleOutput);
  setRunFeedback(consoleOutput);
  draftStore.retry();
  const lesson = getCurrentLesson();
  const code = codeEditor.value;
  let validation = { ok: false, message: "请先写一点代码再检查。" };
  let checkSummary = "已核对任务结构，请在本关指定的工具中验证实际结果。";
  const hasCases = Boolean(lesson.runCases?.length);

  if (!code.trim()) {
    consoleOutput.textContent = validation.message;
    runMeta.textContent = "task-needs-work";
    runMeta.className = "run-meta status-warn";
    return;
  }

  if (!getRunInstruction(lesson)) {
    const controller = new AbortController();
    setPendingRun(consoleOutput, controller);
    hideNextLessonAction();
    consoleOutput.textContent = usesLocalRunner ? "正在使用本机 JDK 验证..." : "正在使用云端 JDK 17 验证...";
    runMeta.textContent = "验证中";
    runMeta.className = "run-meta";
    const timeout = setTimeout(() => controller.abort(), usesLocalRunner ? 25_000 : 40_000);
    let verification;
    try {
      verification = await verifySubmission(lesson, code, controller.signal);
    } catch (error) {
      verification = {
        result: {
          status: "run-error",
          stderr: controller.signal.aborted
            ? usesLocalRunner
              ? "本机验证超时，请重试。"
              : "云端验证超时，请稍后重试。"
            : error?.isRateLimit
              ? error.message
              : usesLocalRunner
                ? "无法连接本地 Java 服务，请重试。"
                : "无法连接云端 Java 服务，请检查网络或稍后重试。"
        },
        kind: usesLocalRunner ? "本机验证" : "云端验证"
      };
    } finally {
      clearTimeout(timeout);
    }
    if (pendingRuns.get(consoleOutput) !== controller) return;
    setPendingRun(consoleOutput, null);
    if (!syncProgressReset() || getCurrentLesson() !== lesson) return;
    if (codeEditor.value !== code) {
      consoleOutput.textContent = "代码已修改，请重新提交。";
      runMeta.textContent = "等待提交";
      return;
    }
    const { result, kind } = verification;
    if (result.status !== "success") {
      renderRunResult(result, consoleOutput, runMeta);
      return;
    }
    checkSummary = kind + "通过。";
    validation = hasCases
      ? { ok: checkFoundationSyntax(lesson, code), message: "输出已匹配，请再用本关要求练习的写法实现。" }
      : gradeJavaLesson(lesson, code);
  } else {
    validation = gradeJavaLesson(lesson, code);
  }

  if (validation.ok) {
    const previousCompleted = Math.max(completedLessons, readStoredProgress());
    const nextCompleted = Math.max(previousCompleted, currentLessonIndex + 1);
    const nextLesson = getLessonContents()[nextCompleted];
    const didUnlock = nextCompleted > previousCompleted;

    saveProgress(nextCompleted);
    renderLevels();
    const projectEntry = document.querySelector("#projectEntry");
    if (projectEntry && completedLessons >= 24) projectEntry.hidden = false;

    const lines = [`Task passed: ${currentLessonIndex + 1}. ${lesson.title}`, `Progress: ${completedLessons}/${totalLessons}`];
    if (didUnlock && nextLesson) {
      lines.push(`Unlocked: ${nextCompleted + 1}. ${nextLesson.title}`);
    } else if (completedLessons >= totalLessons) {
      lines.push("All lessons completed.");
    }
    lines.push(checkSummary);

    consoleOutput.textContent = lines.join("\n");
    runMeta.textContent = "task-passed";
    runMeta.className = "run-meta status-success";
    setNextLessonAction(currentLessonIndex + 1);
    return;
  }

  consoleOutput.textContent = validation.message;
  runMeta.textContent = "task-needs-work";
  runMeta.className = "run-meta status-warn";
  hideNextLessonAction();
}

function openFocusEditor() {
  draftStore.retry();
  focusStdinInput.value = stdinInput.value;
  const busy = pendingRuns.has(consoleOutput);
  focusOutput.textContent = busy ? "" : consoleOutput.textContent;
  focusRunMeta.textContent = busy ? "等待运行" : runMeta.textContent;
  focusRunMeta.className = busy ? "" : runMeta.className.replace("run-meta", "").trim();
  setRunFeedback(focusOutput, !busy && runMeta.classList.contains("status-error") ? consoleOutput.textContent : "");
  focusHasRun = false;
  setAnswerDrawer(false);
  const { selectionStart, selectionEnd, selectionDirection } = codeEditor;
  codeEditor.blur();
  focusModal.close();
  focusModal.showModal();
  codeEditor.focus({ preventScroll: true });
  codeEditor.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
}

function closeFocusEditor() {
  if (!focusModal.matches(":modal")) return;
  const wasRunning = pendingRuns.has(focusOutput);
  cancelRun(focusOutput);
  stdinInput.value = focusStdinInput.value;
  draftStore.retry();
  if (focusHasRun && !wasRunning) {
    cancelRun(consoleOutput);
    consoleOutput.textContent = focusOutput.textContent;
    runMeta.textContent = focusRunMeta.textContent;
    runMeta.className = ("run-meta " + focusRunMeta.className).trim();
    setRunFeedback(consoleOutput, focusRunMeta.classList.contains("status-error") ? consoleOutput.textContent : "");
  }
  const { selectionStart, selectionEnd, selectionDirection } = codeEditor;
  codeEditor.blur();
  focusModal.close();
  focusModal.show();
  codeEditor.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  openFocusButton.focus({ preventScroll: true });
}

function runActiveEditor() {
  if (!focusModal.matches(":modal")) {
    runCode();
    return;
  }
  focusHasRun = true;
  draftStore.retry();
  runCode(codeEditor, focusOutput, focusRunMeta, focusStdinInput);
}

function bindEvents() {
  catalogToggle.addEventListener("click", () => setCatalog(catalogToggle.getAttribute("aria-expanded") === "false"));
  document.querySelector("#backToLesson").addEventListener("click", showCurrentTask);
  levelList.addEventListener("keydown", event => {
    if (event.key === "Escape" && studyGrid.classList.contains("catalog-open")) {
      setCatalog(false);
      catalogToggle.focus();
    }
  });
  levelList.addEventListener("click", (event) => {
    const item = event.target.closest(".level-item");
    if (!item) return;
    const lessonIndex = Number(item.dataset.lessonIndex || 0);
    if (item.disabled || isLessonLocked(lessonIndex)) return;
    loadLesson(lessonIndex);
    setCatalog(false);
    if (stackedLayout.matches) showCurrentTask();
  });
  runButton.addEventListener("click", runActiveEditor);
  codeEditor.addEventListener("input", () => {
    setRunFeedback(consoleOutput);
    setRunFeedback(focusOutput);
    saveCurrentDraft();
  });
  downloadDrafts.addEventListener("click", () => {
    const { sources } = draftStore.status(getCurrentLesson(), codeEditor.value);
    if (sources.length === 1) {
      download(new Blob(sources, { type: "text/plain;charset=utf-8" }), "Main.java");
      return;
    }
    const files = Object.fromEntries(sources.map((source, index) =>
      [index === 0 ? "current/Main.java" : "version-" + index + "/Main.java", source]));
    download(zipFiles(files, "java-drafts"), "java-drafts.zip");
  });
  openFocusButton.addEventListener("click", openFocusEditor);
  closeFocusButton.addEventListener("click", closeFocusEditor);
  focusRunButton.addEventListener("click", runActiveEditor);
  bindEditorShortcuts(codeEditor, runActiveEditor);
  bindEditorChrome(codeEditor, editorLines);
  focusModal.addEventListener("click", (event) => {
    if (event.target === focusModal) closeFocusEditor();
  });
  focusModal.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeFocusEditor();
  });
  showAnswer.addEventListener("click", () => {
    const open = !answerDrawer.classList.contains("is-open");
    setAnswerDrawer(open);
    if (open) closeAnswer.focus();
  });
  closeAnswer.addEventListener("click", () => {
    setAnswerDrawer(false);
    showAnswer.focus();
  });
  answerDrawer.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAnswer.click();
  });
  document.querySelector("#clearConsole").addEventListener("click", () => {
    cancelRun(consoleOutput);
    setRunFeedback(consoleOutput);
    consoleOutput.textContent = "";
    runMeta.textContent = "已清空";
    runMeta.className = "run-meta";
  });
  document.querySelector("#clearStdin").addEventListener("click", () => {
    stdinInput.value = "";
  });
  submitButton.addEventListener("click", submitTask);
  for (const button of [locateButton, focusLocateButton]) {
    button.addEventListener("click", () => locateCompilerError(button));
  }
  lessonArticle.addEventListener("click", async event => {
    if (event.target.closest("#goToEditor")) {
      practiceColumn.scrollIntoView({ block: "start" });
      codeEditor.focus({ preventScroll: true });
      return;
    }
    const projectButton = event.target.closest("#downloadProject");
    if (projectButton) {
      projectButton.disabled = true;
      const status = document.querySelector("#projectStatus");
      status.textContent = "正在打包";
      try {
        download(await buildTaskManagerZip(), "java-task-manager.zip");
        status.textContent = "";
      } catch {
        status.textContent = "下载失败，请重试。";
      } finally {
        projectButton.disabled = false;
      }
      return;
    }
    if (!event.target.closest("#downloadLessonCode")) return;
    const url = URL.createObjectURL(new Blob([codeEditor.value], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = getRunInstruction(getCurrentLesson()) ? "lesson-" + (currentLessonIndex + 1) + ".txt" : "Main.java";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  });
  nextLessonButton.addEventListener("click", () => {
    const lessonIndex = Number(nextLessonButton.dataset.lessonIndex || -1);
    if (Number.isInteger(lessonIndex) && lessonIndex >= 0 && !isLessonLocked(lessonIndex)) {
      loadLesson(lessonIndex);
      setCatalog(false);
      if (stackedLayout.matches) showCurrentTask();
    }
  });
  resetProgress.addEventListener("click", () => {
    if ((completedLessons > 0 || draftStore.hasDrafts()) && !window.confirm("确认重置学习进度？")) return;

    progressResetId = crypto.randomUUID?.() ?? String(Date.now());
    try {
      localStorage.setItem(resetStorageKey, progressResetId);
    } catch {
      // The current tab can still reset its progress.
    }
    draftStore.reset(progressResetId);
    saveProgress(0);
    loadLesson(0);
    consoleOutput.textContent = `Progress reset.\nLoaded: 1. ${getCurrentLesson().title}`;
    runMeta.textContent = "已重置";
    runMeta.className = "run-meta";
  });
  themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setTheme(currentTheme === "dark" ? "light" : "dark");
    syncAnswerDrawerBounds();
  });
  window.addEventListener("resize", syncAnswerDrawerBounds);
  window.addEventListener("storage", syncStoredChanges);
  window.addEventListener("pagehide", () => draftStore.retry());
}

function boot() {
  completedLessons = readStoredProgress();
  setProgress(completedLessons);
  setTheme(readStoredTheme(), { persist: false });
  let resumeIndex = 0;
  try {
    const savedId = localStorage.getItem(lastLessonStorageKey);
    const savedIndex = getLessonContents().findIndex((lesson) => lesson?.id === savedId);
    if (savedIndex >= 0 && !isLessonLocked(savedIndex)) resumeIndex = savedIndex;
  } catch {}
  loadLesson(resumeIndex);
  bindEvents();
  draftStore.retry();
  syncAnswerDrawerBounds();
}

document.addEventListener("DOMContentLoaded", boot);
