"use strict";

const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("child_process");
const { getBuildInfo } = require("./gen");

const { COMMIT_SHA, PATH } = process.env;

function setEnv(name, value) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
}

beforeEach(() => setEnv("COMMIT_SHA", undefined));

afterEach(() => {
    setEnv("COMMIT_SHA", COMMIT_SHA);
    setEnv("PATH", PATH);
});

test("uses COMMIT_SHA, trimmed", () => {
    process.env.COMMIT_SHA = " abc123\n";
    assert.equal(getBuildInfo().commit, "abc123");
});

test("falls back to git HEAD when COMMIT_SHA is unset or blank", () => {
    const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    assert.equal(getBuildInfo().commit, head);

    process.env.COMMIT_SHA = " ";
    assert.equal(getBuildInfo().commit, head);
});

test("leaves the commit empty when git is unavailable", () => {
    // Emptied, not deleted: without PATH, Node still searches the system default path
    process.env.PATH = "";
    assert.equal(getBuildInfo().commit, "");
});

test("deployedAt is the current time", () => {
    const before = Date.now();
    const { deployedAt } = getBuildInfo();
    assert.ok(deployedAt instanceof Date);
    assert.ok(deployedAt.getTime() >= before && deployedAt.getTime() <= Date.now());
});
