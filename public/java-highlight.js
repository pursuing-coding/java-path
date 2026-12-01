const JAVA_KEYWORDS = new Set([
  "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char",
  "class", "const", "continue", "default", "do", "double", "else", "enum",
  "extends", "final", "finally", "float", "for", "goto", "if", "implements",
  "import", "instanceof", "int", "interface", "long", "native", "new",
  "non-sealed", "package", "permits", "private", "protected", "public",
  "record", "return", "sealed", "short", "static", "strictfp", "super",
  "switch", "synchronized", "this", "throw", "throws", "transient", "try",
  "var", "void", "volatile", "while", "yield"
]);

const JAVA_LITERALS = new Set(["true", "false", "null"]);

const TOKEN_PATTERN =
  /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|@[A-Za-z_][A-Za-z0-9_]*|\b(?:0[xXbB][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d+)?[fFdDlL]?)\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b/g;

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function classifyIdentifier(token, source, endIndex) {
  if (JAVA_KEYWORDS.has(token)) return "jv-keyword";
  if (JAVA_LITERALS.has(token)) return "jv-literal";
  if (/^[A-Z][A-Za-z0-9_$]*$/.test(token)) return "jv-type";
  const rest = source.slice(endIndex);
  if (/^\s*\(/.test(rest)) return "jv-fn";
  return "";
}

/**
 * Highlights Java source code into safe HTML spans for the editor overlay.
 */
export function highlightJava(source = "") {
  if (!source) return "";
  let html = "";
  let lastIndex = 0;

  TOKEN_PATTERN.lastIndex = 0;
  let match;
  while ((match = TOKEN_PATTERN.exec(source)) !== null) {
    const start = match.index;
    const token = match[0];
    if (start > lastIndex) {
      html += escapeHtml(source.slice(lastIndex, start));
    }

    let className = "";
    if (token.startsWith("/*") || token.startsWith("//")) {
      className = "jv-comment";
    } else if (token.startsWith('"') || token.startsWith("'")) {
      className = "jv-string";
    } else if (token.startsWith("@")) {
      className = "jv-meta";
    } else if (/^\d/.test(token)) {
      className = "jv-number";
    } else {
      className = classifyIdentifier(token, source, TOKEN_PATTERN.lastIndex);
    }

    const safeToken = escapeHtml(token);
    html += className ? `<span class="${className}">${safeToken}</span>` : safeToken;
    lastIndex = TOKEN_PATTERN.lastIndex;
  }

  if (lastIndex < source.length) {
    html += escapeHtml(source.slice(lastIndex));
  }
  return html;
}
