import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import vm from "node:vm";
import { matchesOutput } from "../public/submission-grading.js";

const run = promisify(execFile);
const publicDir = new URL("../public/", import.meta.url);
const context = vm.createContext({ window: {} });

for (const name of await readdir(publicDir)) {
  if (!/^lesson-content-level\d+\.js$/.test(name)) continue;
  const source = await readFile(new URL(name, publicDir), "utf8");
  vm.runInContext(source, context, { filename: name });
}

const lessons = Object.values(context.window).flat();
const standalone = lessons.filter(lesson =>
  !lesson.runInstruction && /\bpublic\s+class\s+Main\b/.test(lesson.answerCode)
);

await run("javac", ["-version"], { timeout: 10_000 }).catch(error => {
  throw new Error("请先安装 JDK 并确认 javac 可用。\n" + (error.stderr || error.message));
});

let samples = 0;
const failures = [];
const remaining = [...standalone];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let lesson; (lesson = remaining.shift());) {
    const cwd = await mkdtemp(join(tmpdir(), "java-path-lesson-"));
    try {
      await writeFile(join(cwd, "Main.java"), lesson.answerCode);
      await run("javac", ["-encoding", "UTF-8", "-proc:none", "Main.java"], { cwd, timeout: 15_000 });
      for (const sample of lesson.runCases ?? []) {
        const stdout = await new Promise((resolve, reject) => {
          const child = execFile("java", ["Main"], { cwd, timeout: 10_000 }, (error, output) => {
            if (error) reject(error);
            else resolve(output.replaceAll("\r\n", "\n").trim());
          });
          child.stdin.on("error", () => {});
          child.stdin.end(sample.stdin);
        });
        assert.ok(matchesOutput(stdout, sample), sample.label + "\n预期：" + sample.expectedOutput + "\n实际：" + stdout);
        samples++;
      }
    } catch (error) {
      failures.push(lesson.id + "\n" + (error.stderr || error.message));
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  }
}));

assert.deepEqual(failures, [], "本机 JDK 验证失败。");
console.log(standalone.length + " 关单文件参考答案通过编译，" + samples + " 组运行用例通过。");
