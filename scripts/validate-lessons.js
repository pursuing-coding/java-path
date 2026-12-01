import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { checkFoundationSyntax, gradeJavaLesson, matchesOutput } from "../public/submission-grading.js";
import { runTeachingPreview } from "../public/teaching-preview.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const outlineSource = fs.readFileSync(path.join(publicDir, "course-outline.js"), "utf8");
const groupsStart = outlineSource.indexOf("window.COURSE_GROUPS = ");
const groupsEnd = outlineSource.lastIndexOf(";");

if (groupsStart === -1 || groupsEnd === -1) {
  throw new Error("Could not read COURSE_GROUPS from course-outline.js.");
}

const expectedGroups = vm.runInNewContext(
  outlineSource.slice(groupsStart + "window.COURSE_GROUPS = ".length, groupsEnd).trim()
);
const expectedLessonsByLevel = expectedGroups.map((group) => group.lessons.map((lesson) => lesson.title));
const requiredFields = [
  "id",
  "title",
  "subtitle",
  "intro",
  "syntax",
  "exampleCode",
  "task",
  "starterCode",
  "answerCode",
  "checks",
  "commonMistakes",
  "sources"
];
const officialSourceHosts = [
  "code.visualstudio.com",
  "commons.apache.org",
  "curl.se",
  "dev.java",
  "dev.mysql.com",
  "docs.docker.com",
  "docs.github.com",
  "docs.gradle.org",
  "docs.junit.org",
  "docs.oracle.com",
  "docs.spring.io",
  "git-scm.com",
  "github.com",
  "google.github.io",
  "httpie.io",
  "jakarta.ee",
  "junit.org",
  "learning.postman.com",
  "man7.org",
  "maven.apache.org",
  "openjdk.org",
  "oracle.com",
  "postgresql.org",
  "spec.openapis.org",
  "spring.io",
  "springdoc.org",
  "swagger.io"
];

function normalizeTitle(title) {
  return title.replace(/\s*[（(].*?[）)]/g, "").trim();
}

const files = fs
  .readdirSync(publicDir)
  .filter((file) => /^lesson-content-level\d+\.js$/.test(file))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

if (files.length === 0) {
  throw new Error("No lesson content files found.");
}

const context = { window: {} };
vm.createContext(context);

for (const file of files) {
  const fullPath = path.join(publicDir, file);
  vm.runInContext(fs.readFileSync(fullPath, "utf8"), context, { filename: file });
}

let total = 0;
const seenIds = new Set();
for (const file of files) {
  const level = Number(file.match(/\d+/)[0]);
  const key = `LESSON_CONTENT_LEVEL${level}`;
  const lessons = context.window[key];
  const expectedTitles = expectedLessonsByLevel[level - 1] || [];

  if (!Array.isArray(lessons)) {
    throw new Error(`${key} is not an array.`);
  }

  if (lessons.length !== expectedTitles.length) {
    throw new Error(`${key} has ${lessons.length} lessons, expected ${expectedTitles.length}.`);
  }

  lessons.forEach((lesson, index) => {
    const missing = requiredFields.filter((field) => !(field in lesson));
    if (missing.length > 0) {
      throw new Error(`${key}[${index}] missing fields: ${missing.join(", ")}`);
    }

    const normalizedLessonTitle = normalizeTitle(lesson.title);
    const normalizedExpectedTitle = normalizeTitle(expectedTitles[index]);
    const titleMatches =
      normalizedLessonTitle === normalizedExpectedTitle ||
      expectedTitles[index].includes(lesson.title) ||
      lesson.title.includes(expectedTitles[index]);

    if (!titleMatches) {
      throw new Error(`${key}[${index}] title "${lesson.title}" does not match "${expectedTitles[index]}".`);
    }

    if (seenIds.has(lesson.id)) {
      throw new Error(`Duplicate lesson id: ${lesson.id}`);
    }
    seenIds.add(lesson.id);

    for (const field of ["intro", "syntax", "checks", "commonMistakes", "sources"]) {
      if (!Array.isArray(lesson[field])) {
        throw new Error(`${key}[${index}].${field} must be an array.`);
      }

      if (lesson[field].length === 0) {
        throw new Error(`${key}[${index}].${field} must not be empty.`);
      }
    }

    if (!String(lesson.exampleCode || "").trim() || !String(lesson.answerCode || "").trim()) {
      throw new Error(lesson.id + " needs exampleCode and answerCode.");
    }

    if (level <= 3) {
      if (!lesson.practiceHint || !Array.isArray(lesson.runCases) || !lesson.runCases.length) {
        throw new Error(lesson.id + " needs a hint and runtime samples.");
      }
      for (const sample of lesson.runCases) {
        if (!sample.label || typeof sample.stdin !== "string" || typeof sample.expectedOutput !== "string" ||
            !matchesOutput(sample.expectedOutput, sample)) {
          throw new Error(lesson.id + " has an invalid runtime sample.");
        }
      }
      if (!checkFoundationSyntax(lesson, lesson.answerCode)) {
        throw new Error(lesson.id + " reference answer did not satisfy the practice syntax.");
      }
    } else {
      if (lesson.intro.join("").length < 120 || lesson.syntax.length < 5 ||
          lesson.checks.length < 4 || lesson.commonMistakes.length < 4) {
        throw new Error(lesson.id + " needs richer course material.");
      }
      if (!gradeJavaLesson(lesson, lesson.answerCode).ok) {
        throw new Error(lesson.id + " reference answer did not satisfy the grading rules.");
      }
      if (gradeJavaLesson(lesson, lesson.starterCode).ok || gradeJavaLesson(lesson, "").ok) {
        throw new Error(lesson.id + " accepts unfinished work.");
      }
    }

    lesson.sources.forEach((source, sourceIndex) => {
      if (!source.title || !source.url) {
        throw new Error(`${key}[${index}].sources[${sourceIndex}] needs title and url.`);
      }

      const url = new URL(source.url);
      const host = url.hostname.replace(/^www\./, "");
      const isOfficial = officialSourceHosts.some((domain) => host === domain || host.endsWith(`.${domain}`));

      if (url.protocol !== "https:") {
        throw new Error(`${key}[${index}].sources[${sourceIndex}] must use https.`);
      }
      if (!isOfficial) {
        throw new Error(`${key}[${index}].sources[${sourceIndex}] is not on the official source host allowlist: ${host}`);
      }
    });
  });

  total += lessons.length;
  console.log(`${key}: ${lessons.length} lessons`);
}

const expectedTotal = expectedLessonsByLevel.flat().length;
if (total !== expectedTotal) {
  throw new Error(`Total authored lessons ${total}, expected ${expectedTotal}.`);
}

console.log(`Total authored lessons: ${total}`);

const main = (body) => "class Main { public static void main(String[] args) { " + body + " } }";
const previewChecks = [
  [main('System.out.println(3 + 4);'), "7\n"],
  [main('String name = "Ada"; System.out.println(name + ": " + 3 + 4);'), "Ada: 34\n"],
  [main('int n = 2; System.out.println(n); n = 3;'), ""],
  [main('if (true) System.out.println("hello"); else System.out.println("bye");'), ""],
  [main('System.out.println("ok"); System.out.println(missing);'), ""]
];
for (const [source, expectedOutput] of previewChecks) {
  const result = runTeachingPreview(source);
  if (result.stdout !== expectedOutput || result.status !== (expectedOutput ? "learning-preview" : "preview-limited")) {
    throw new Error("Unexpected teaching preview result for " + source);
  }
}

const fullString = "a".repeat(6000);
const previewLimitChecks = [
  ["exact string and output limit", main(`String half = "${fullString}"; System.out.print(half + half);`), "learning-preview", fullString + fullString],
  ["oversized concatenation before printing", main(`String half = "${fullString}"; String large = half + half + 1; System.out.println("small");`), "preview-limited", ""],
  ["oversized literal before printing", main(`String large = "${fullString + fullString}a"; System.out.println("small");`), "preview-limited", ""],
  ["newline exceeds output limit", main(`String half = "${fullString}"; System.out.println(half + half);`), "preview-limited", ""],
  ["large source with small output", main(' '.repeat(20000) + 'System.out.println("small");'), "preview-limited", ""]
];
const failedPreviewLimits = previewLimitChecks.filter(([, source, status, stdout]) => {
  const result = runTeachingPreview(source);
  return result.status !== status || result.stdout !== stdout;
});
if (failedPreviewLimits.length) {
  throw new Error("Unexpected preview limits: " + failedPreviewLimits.map(([name]) => name).join(", "));
}

console.log("Course structure, runtime sample definitions, and preview checks passed.");
