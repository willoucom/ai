// Lint every Markdown file of the repository with the linter that lint.sh
// installed, fix what can be fixed automatically, and report the rest.
//
// The repository is not trusted: the linter loads no code from it, writes to
// no file outside it, and lints no file that git ignores.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const skill = dirname(fileURLToPath(import.meta.url));
const installed = join(skill, "node_modules", "markdownlint-cli2");
const linter = join(installed, "markdownlint-cli2-bin.mjs");
const reference = join(skill, ".markdownlint-cli2.jsonc");
// The parsers of the linter itself, so that a configuration is read here
// exactly as the linter reads it, escape sequences of the key names included.
const { default: parseJsonc } = await import(pathToFileURL(join(installed, "parsers", "jsonc-parse.mjs")));
const { default: parseYaml } = await import(pathToFileURL(join(installed, "parsers", "yaml-parse.mjs")));

// The configuration files the linter looks for, in every directory from the
// root of the repository down to the directory of each linted file.
const CONFIGURATIONS = [
  ".markdownlint-cli2.jsonc",
  ".markdownlint-cli2.yaml",
  ".markdownlint-cli2.cjs",
  ".markdownlint-cli2.mjs",
  ".markdownlint.jsonc",
  ".markdownlint.json",
  ".markdownlint.yaml",
  ".markdownlint.yml",
  ".markdownlint.cjs",
  ".markdownlint.mjs",
];
// A .cjs or .mjs configuration is code. In the other ones, these keys make the
// linter load a module, or a configuration that can be a .cjs or .mjs file.
const MODULE = /\.[cm]js$/;
const MODULE_KEYS = new Set(["customRules", "markdownItPlugins", "outputFormatters", "modulePaths", "extends"]);
// Dependencies, and the worktrees of .claude/worktrees: each holds a whole
// checkout of its own, whose work in progress the fixes would rewrite.
const EXCLUDED = /(^|\/)(node_modules|vendor|\.venv)\/|^\.claude\/worktrees\//;
// Windows limits the length of a command line: the files go in batches.
const BATCH_LENGTH = 8000;

process.chdir(execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());

// The tracked and untracked files that git does not ignore. A symbolic link is
// left out: the fixes would write to its target, wherever it is.
const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.md"],
  { encoding: "utf8", maxBuffer: 1 << 30 },
)
  .split("\0")
  .filter((file) => file && !EXCLUDED.test(file) && existsSync(file) && !lstatSync(file).isSymbolicLink());

// Tell whether a parsed configuration holds a key that loads code, at any depth.
const loadsCode = (value) =>
  value !== null &&
  typeof value === "object" &&
  Object.entries(value).some(([key, child]) => MODULE_KEYS.has(key) || loadsCode(child));

// Tell whether a configuration file loads code. A file that does not parse is
// refused too: what the linter would make of it is not known.
const fileLoadsCode = (path) => {
  if (MODULE.test(path)) {
    return true;
  }
  const parse = /\.ya?ml$/.test(path) ? parseYaml : parseJsonc;
  try {
    return loadsCode(parse(readFileSync(path, "utf8")));
  } catch {
    return true;
  }
};

const directories = new Set(["."]);
for (const file of files) {
  for (let directory = dirname(file); directory !== "."; directory = dirname(directory)) {
    directories.add(directory);
  }
}
const refused = [];
for (const directory of directories) {
  for (const name of CONFIGURATIONS) {
    const path = join(directory, name);
    if (existsSync(path) && fileLoadsCode(path)) {
      refused.push(path);
    }
  }
}

// The linter reads a configuration at the root by itself. A `markdownlint-cli2`
// key of package.json is read only when passed to it; without either, the
// reference configuration of this skill applies.
let configuration = ["--config", reference];
if (CONFIGURATIONS.some((name) => existsSync(name))) {
  configuration = [];
} else if (existsSync("package.json")) {
  let value;
  try {
    value = parseJsonc(readFileSync("package.json", "utf8"))?.["markdownlint-cli2"];
  } catch {
    refused.push("package.json");
  }
  if (value !== null && typeof value === "object") {
    if (loadsCode(value)) {
      refused.push("package.json");
    }
    configuration = ["--config", "package.json", "--configPointer", "/markdownlint-cli2"];
  }
}

if (refused.length > 0) {
  console.error(
    "Nothing linted: these markdownlint configurations load code from the repository, " +
      "which this skill never runs, or do not parse:\n" +
      refused.map((path) => `- ${path}`).join("\n"),
  );
  process.exit(1);
}

if (files.length === 0) {
  console.log("No Markdown file to lint.");
  process.exit(0);
}

// `--no-globs` drops the `globs` of a configuration, which would add files to
// the list. Every file name is passed after a `:`, which makes it a literal
// path: otherwise the linter reads it as a glob, which a name such as
// `{..,x}/a.md` could make match files outside the repository.
const command = [linter, "--no-globs", "--fix", ...configuration];
let status = 0;
let batch = [];
let length = 0;
const lint = () => {
  const result = spawnSync(process.execPath, [...command, ...batch], { stdio: "inherit" });
  status = Math.max(status, result.status ?? 1);
  batch = [];
  length = 0;
};
for (const file of files) {
  if (batch.length > 0 && length + file.length > BATCH_LENGTH) {
    lint();
  }
  batch.push(`:${file}`);
  length += file.length + 2;
}
if (batch.length > 0) {
  lint();
}
process.exit(status);
