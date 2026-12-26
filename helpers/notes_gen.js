"use strict";

// Generates web/notes/*.html and web/book-notes/*.html from the Markdown in
// content/, using Pandoc (https://pandoc.org), which must be installed.
// Runs before gen.js, which adds the pages to the sitemap.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const TEMPLATE = path.join(__dirname, "notes_template.html");
const ANALYTICS_TAG = "ganalyticstag.txt";

// Course notes get a contents list, a PDF link and MathJax. DiS only has simple
// maths, which Pandoc writes as plain HTML, and needs a deeper contents list.
const DEFAULTS = { tocDepth: 4, mathjax: true };
const OVERRIDES = { DiS: { tocDepth: 5, mathjax: false } };

function courseNoteArgs(name) {
    const { tocDepth, mathjax } = { ...DEFAULTS, ...OVERRIDES[name] };
    return [
        "--css", "../styles/notes_style.css",
        "--toc", `--toc-depth=${tocDepth}`,
        // The page title is the h1, so the note's own headings start at h2.
        "--shift-heading-level-by=1",
        "--variable", `name=${name}`,
        ...(mathjax ? ["--mathjax", "--variable", "mathjax=true"] : []),
    ];
}

function generate(dir, extraArgs) {
    const folder = path.join("content", dir);
    fs.mkdirSync(path.join("web", dir), { recursive: true });
    for (const file of fs.readdirSync(folder).filter((file) => file.endsWith(".md")).sort()) {
        const name = path.basename(file, ".md");
        const markdown = fs.readFileSync(path.join(folder, file), "utf8");
        const [firstLine] = markdown.split("\n", 1);
        if (!firstLine.startsWith("# ")) {
            throw new Error(`${folder}/${file} must start with a "# Title" line`);
        }

        const output = path.join("web", dir, `${name}.html`);
        execFileSync("pandoc", [
            "--from", "markdown", "--to", "html5", "--standalone",
            "--template", TEMPLATE,
            "--metadata", `title=${firstLine.slice(2).trim()}`,
            "--metadata", "author=Satvik Gupta",
            "--include-in-header", ANALYTICS_TAG,
            ...extraArgs(name),
            "--output", output,
        ], { input: markdown.slice(firstLine.length), stdio: ["pipe", "inherit", "inherit"] });
        console.log(`Generated: ${output}`);
    }
}

generate("notes", courseNoteArgs);
generate("book-notes", () => ["--css", "../styles.css"]);
