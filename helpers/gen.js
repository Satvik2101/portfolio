"use strict";

// Generates the site's pages, the data files for the playground and shell, and the
// sitemap. Runs after notes_gen.js, so that the sitemap includes the notes pages.

const fs = require("fs");
const path = require("path");

const { buildShellFiles } = require("./shell_files");

const pages = {
    "index.html": require("../build/Index"),
    "more.html": require("../build/More"),
    "notes.html": require("../build/Notes"),
    "404.html": require("../build/404"),
    "time-table.html": require("../build/TimeTable"),
    "conway.html": require("../build/Conway"),
    "login.html": require("../build/Login"),
    "success.html": require("../build/Success"),
    "year.html": require("../build/Year"),
    "book-notes.html": require("../build/Book-Notes"),
    "lucid-playground.html": require("../build/Lucid-Playground"),
    "shell.html": require("../build/Shell"),
};

const SITE_URL = "https://www.satvikgupta.com";

function write(file, content) {
    fs.writeFileSync(path.join("web", file), content);
    console.log(`Generated: web/${file}`);
}

// The installed Lucid package (code and type definitions), for the playground.
function lucidBundle() {
    const root = path.dirname(require.resolve("@satvik2101/lucid/package.json"));
    const read = (pattern) => Object.fromEntries(fs.globSync(pattern, { cwd: root }).sort()
        .map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")]));

    return {
        version: require("@satvik2101/lucid/package.json").version,
        js: read("{*,tags/*,utils/*}.js"),
        types: read("{*,tags/*,utils/*}.d.ts"),
    };
}

// Lists every page and PDF in web/. Pages are served without their .html extension.
function sitemap() {
    const urls = fs.globSync("**/*.{html,pdf}", { cwd: "web" })
        .filter((file) => file !== "404.html")
        .map((file) => `${SITE_URL}/${file.replace(/^index\.html$|\.html$/, "")}`)
        .sort();

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `<url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;
}

for (const [file, { default: Page }] of Object.entries(pages)) write(file, new Page().toString());
write("scripts/lucid-package.json", JSON.stringify(lucidBundle()));
write("scripts/shell-files.json", JSON.stringify(buildShellFiles()));
write("sitemap.xml", sitemap());
