"use strict";

const { test } = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "../..");

test("the Build step passes the commit to the footer", () => {
    const workflow = fs.readFileSync(path.join(ROOT, ".github/workflows/deploy.yml"), "utf8");
    const build = workflow.split(/^ {6}- /m).find(step => step.startsWith("name: Build\n"));

    assert.ok(build, "no Build step");
    assert.match(build, /^ {8}env:\n(?: {10}.*\n)*? {10}COMMIT_SHA: \$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}$/m);
});

test("the manifest leaves out test files", t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "manifest-"));
    t.after(() => fs.rmSync(dir, { recursive: true }));

    fs.mkdirSync(path.join(dir, "build"));
    fs.mkdirSync(path.join(dir, "web/tests"), { recursive: true });
    for (const file of ["index.html", "app.js", "app.test.js", "tests/data.js", "tests/styles.test.js"]) {
        fs.writeFileSync(path.join(dir, "web", file), file);
    }

    execFileSync(process.execPath, [path.join(ROOT, "helpers/manifest.js")], { cwd: dir });

    const manifest = JSON.parse(fs.readFileSync(path.join(dir, "build/manifest.json"), "utf8"));
    assert.deepStrictEqual(Object.keys(manifest).sort(), ["app.js", "index.html", "tests/data.js"]);
});
