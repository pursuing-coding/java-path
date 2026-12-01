const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const indexPath = path.join(publicDir, "index.html");

function computeAssetVersion() {
  const hash = crypto.createHash("sha256");
  const files = fs
    .readdirSync(publicDir)
    .filter((file) => file === "styles.css" || file.endsWith(".js"))
    .sort();

  for (const file of files) {
    hash.update(file);
    hash.update("\0");
    hash.update(fs.readFileSync(path.join(publicDir, file)));
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 12);
}

const version = computeAssetVersion();
const original = fs.readFileSync(indexPath, "utf8");
const updated = original
  .replace(/href="\.\/styles\.css(?:\?v=[^"]*)?"/g, `href="./styles.css?v=${version}"`)
  .replace(/src="\.\/([^"?]+\.js)(?:\?v=[^"]*)?"/g, `src="./$1?v=${version}"`);

if (process.argv.includes("--check")) {
  if (original !== updated) {
    console.error(`public/index.html asset versions are out of date (expected ?v=${version}). Run: node scripts/sync-version.cjs`);
    process.exit(1);
  }
  console.log(`Asset versions in sync: ?v=${version}`);
  process.exit(0);
}

if (original !== updated) {
  fs.writeFileSync(indexPath, updated, "utf8");
  console.log(`Updated public/index.html asset versions to ?v=${version}`);
} else {
  console.log(`public/index.html already up to date (?v=${version})`);
}
