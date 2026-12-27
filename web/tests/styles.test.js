const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs
    .readFileSync(path.join(__dirname, "../styles.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

// Innermost blocks only, so rules inside @media are included.
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({
    selectors: selectors.split(",").map((s) => s.trim()),
    body,
}));

function bodyOf(selector) {
    return rules.filter((r) => r.selectors.includes(selector)).map((r) => r.body).join("\n");
}

test("site footer is styled with colours defined in both themes", () => {
    const footer = bodyOf(".site-footer");
    assert.notEqual(footer.trim(), "", ".site-footer rule is missing");

    const variables = [...footer.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
    assert.notEqual(variables.length, 0, ".site-footer should use theme variables");
    for (const theme of [":root", "body.dark-mode"]) {
        const defined = [...bodyOf(theme).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
        for (const variable of variables) {
            assert.ok(defined.includes(variable), `${variable} is not defined in ${theme}`);
        }
    }
});

// The shell and time-table pages load styles.css too, and have their own footers.
test("no rule targets every footer element", () => {
    const bare = rules.flatMap((r) => r.selectors).filter((s) => /(^|[\s>+~])footer(?![\w.#-])/.test(s));
    assert.deepEqual(bare, []);
});
