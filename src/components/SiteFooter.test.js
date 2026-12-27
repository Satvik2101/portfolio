"use strict";

// Tests the compiled output in build/, so compile first (`make test` does).
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const ROOT = path.join(__dirname, "../..");
const load = (name) => require(path.join(ROOT, "build", name)).default;

const SiteFooter = load("components/SiteFooter");
const rawData = require(path.join(ROOT, "raw.json"));

const SHA = "0123456789abcdef0123456789abcdef01234567";
const buildInfo = { commit: SHA, deployedAt: new Date("2026-09-06T04:05:00Z") };
const DEPLOYED = 'Deployed <time datetime="2026-09-06T04:05:00.000Z">6 Sep 2026, 04:05 UTC</time>';
const FOOTER = `<footer class="site-footer">Commit <a href="https://github.com/Satvik2101/portfolio/commit/${SHA}">0123456</a> · ${DEPLOYED}</footer>`;

// Every test starts from the same build info.
test.beforeEach(() => {
    SiteFooter.buildInfo = buildInfo;
});

test("links the short commit ID and shows the deploy time", () => {
    assert.equal(new SiteFooter().toString(), FOOTER);
});

test("omits the commit when it is unknown", () => {
    SiteFooter.buildInfo = { ...buildInfo, commit: "" };
    assert.equal(new SiteFooter().toString(), `<footer class="site-footer">${DEPLOYED}</footer>`);
});

test("fails when the build info was never set", () => {
    SiteFooter.buildInfo = undefined;
    assert.throws(() => new SiteFooter(), /Set SiteFooter\.buildInfo/);
});

test("shows UTC whatever the local timezone", (t) => {
    const original = process.env.TZ;
    t.after(() => {
        if (original === undefined) delete process.env.TZ;
        else process.env.TZ = original;
    });
    process.env.TZ = "Asia/Kolkata";

    // Already 1 January 2027 in Kolkata.
    const deployedAt = new Date("2026-12-31T23:30:00Z");
    assert.equal(deployedAt.getFullYear(), 2027, "the timezone change took effect");
    SiteFooter.buildInfo = { commit: "", deployedAt };
    assert.match(new SiteFooter().toString(), />31 Dec 2026, 23:30 UTC</);
});

const pages = {
    "Index": [rawData],
    "More": [rawData],
    "Notes": [],
    "Book-Notes": [],
    "404": [],
};

for (const [name, args] of Object.entries(pages)) {
    test(`${name} ends its body with the footer`, () => {
        const html = new (load(name))(...args).toString();
        assert.ok(html.includes(`${FOOTER}</body>`));
    });
}
