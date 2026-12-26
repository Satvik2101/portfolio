"use strict";

// Generates web/notes/*.html and web/book-notes/*.html from the Markdown in
// content/. Pandoc converts the text, and src/NotePage.ts is the page around it.
// Runs before gen.js, which adds the pages to the sitemap and adds analytics.

const fs = require("fs");
const path = require("path");
const NotePage = require("../build/NotePage").default;

// Makes Pandoc return only the contents list and the note itself.
const SEPARATOR = "<!-- end of contents -->";
const TEMPLATE = `$table-of-contents$\n${SEPARATOR}\n$body$`;

// DiS only has simple maths, which Pandoc writes as plain HTML, and needs a
// deeper contents list.
const COURSE_NOTE_DEFAULTS = { tocDepth: 4, mathjax: true };
const COURSE_NOTE_OVERRIDES = { DiS: { tocDepth: 5, mathjax: false } };

function readNotes(dir) {
    const folder = path.join("content", dir);
    return fs.readdirSync(folder).filter((file) => file.endsWith(".md")).sort().map((file) => {
        const markdown = fs.readFileSync(path.join(folder, file), "utf8");
        const [firstLine] = markdown.split("\n", 1);
        if (!firstLine.startsWith("# ")) {
            throw new Error(`${folder}/${file} must start with a "# Title" line`);
        }
        return { name: path.basename(file, ".md"), title: firstLine.slice(2).trim(), markdown: markdown.slice(firstLine.length) };
    });
}

function writePage(dir, name, props) {
    const output = path.join("web", dir, `${name}.html`);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, new NotePage(props).toString());
    console.log(`Generated: ${output}`);
}

async function generate() {
    // pandoc-wasm is an ES module, so it can't be loaded with require().
    const { convert } = await import("pandoc-wasm");

    async function toHtml(markdown, options) {
        const { stdout, stderr } = await convert(
            { from: "markdown", to: "html5", standalone: true, template: "note.html", ...options },
            markdown,
            { "note.html": TEMPLATE },
        );
        if (stderr) console.warn(stderr);
        const [contents, body] = stdout.split(SEPARATOR);
        if (!body?.trim()) throw new Error("Pandoc returned no content");
        return { contents, body };
    }

    for (const { name, title, markdown } of readNotes("notes")) {
        const { tocDepth, mathjax } = { ...COURSE_NOTE_DEFAULTS, ...COURSE_NOTE_OVERRIDES[name] };
        const { contents, body } = await toHtml(markdown, {
            "table-of-contents": true,
            "toc-depth": tocDepth,
            // The page title is the h1, so the note's own headings start at h2.
            "shift-heading-level-by": 1,
            "html-math-method": { method: mathjax ? "mathjax" : "plain" },
        });
        writePage("notes", name, {
            title, body, mathjax,
            stylesheet: "../styles/notes_style.css",
            sidebar: { contents, pdfUrl: `/notes/pdfs/${name}.pdf` },
        });
    }

    for (const { name, title, markdown } of readNotes("book-notes")) {
        const { body } = await toHtml(markdown, {});
        writePage("book-notes", name, { title, body, stylesheet: "../styles.css" });
    }
}

generate().catch((error) => {
    console.error("Error generating the notes pages:", error);
    process.exit(1);
});
