export function attachEditorCaret(editor) {
  const height = 14;
  const metrics = document.createElement("canvas").getContext("2d");
  if (!metrics) return () => {};

  const buffer = editor.parentElement;
  const finePointer = matchMedia("(pointer: fine)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const mirror = document.createElement("pre");
  const mirrorContent = document.createElement("span");
  const text = document.createTextNode("");
  mirrorContent.append(text);
  mirror.append(mirrorContent);
  mirror.className = "editor-measure";
  mirror.setAttribute("aria-hidden", "true");

  const caret = document.createElement("span");
  caret.className = "editor-caret";
  caret.style.height = height + "px";
  caret.setAttribute("aria-hidden", "true");
  caret.hidden = true;
  buffer.append(mirror, caret);

  const range = document.createRange();
  let frame = null;
  let composing = false;
  let mirroredValue;
  let measuredFont;
  let letter;

  function hide() {
    caret.hidden = true;
    editor.classList.remove("has-compact-caret");
  }

  function draw() {
    frame = null;
    const { value, selectionStart, selectionEnd, scrollLeft, scrollTop, clientWidth, clientHeight } = editor;
    if (document.activeElement !== editor || !document.hasFocus() || composing ||
        selectionStart !== selectionEnd || !finePointer.matches || forcedColors.matches) {
      hide();
      return;
    }

    const lineStart = selectionStart === 0 ? 0 : value.lastIndexOf("\n", selectionStart - 1) + 1;
    const lineEnd = value.indexOf("\n", selectionStart);
    const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
    // Let the browser map the insertion position on bidirectional lines.
    if (/[\u0590-\u08ff\u202a-\u202e\u2066-\u2069]/.test(line)) {
      hide();
      return;
    }

    if (value !== mirroredValue) {
      mirroredValue = value;
      // Keep a measurable position after a trailing newline or in an empty editor.
      text.data = value + "\u200b";
    }
    range.setStart(text, selectionStart);
    range.collapse(true);

    const style = getComputedStyle(editor);
    const font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    if (font !== measuredFont) {
      measuredFont = font;
      metrics.font = font;
      letter = metrics.measureText("H");
    }

    const bounds = range.getBoundingClientRect();
    const origin = buffer.getBoundingClientRect();
    const left = bounds.left - origin.left - scrollLeft;
    const baseline = bounds.bottom - origin.top - scrollTop - letter.fontBoundingBoxDescent;
    const top = baseline - (letter.actualBoundingBoxAscent + height) / 2;
    if (!bounds.height || !Number.isFinite(top) || left < 0 || top < 0 ||
        left >= clientWidth || top + height > clientHeight) {
      hide();
      return;
    }

    const x = left + "px";
    const y = top + "px";
    const moved = caret.hidden || caret.style.left !== x || caret.style.top !== y;
    caret.style.left = x;
    caret.style.top = y;
    caret.hidden = false;
    editor.classList.add("has-compact-caret");
    if (moved) {
      const [blink] = caret.getAnimations();
      if (blink) blink.currentTime = 0;
    }
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  for (const event of ["focus", "input", "keydown", "pointerup", "select", "selectionchange", "scroll"]) {
    editor.addEventListener(event, schedule);
  }
  editor.addEventListener("blur", hide);
  editor.addEventListener("compositionstart", () => {
    composing = true;
    hide();
  });
  editor.addEventListener("compositionend", () => {
    composing = false;
    schedule();
  });
  document.addEventListener("selectionchange", schedule);
  document.fonts?.addEventListener("loadingdone", () => {
    measuredFont = undefined;
    schedule();
  });
  window.addEventListener("focus", schedule);
  window.addEventListener("blur", hide);
  finePointer.addEventListener("change", schedule);
  forcedColors.addEventListener("change", schedule);
  return schedule;
}
