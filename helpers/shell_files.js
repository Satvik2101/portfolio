"use strict";

// Builds the file tree visitors see in the live shell's home folder (/shell),
// from raw.json and the notes pages. Returned as nested objects: a string is a
// file's content, an object is a folder.

const fs = require("fs");
const path = require("path");
const TurndownService = require("turndown");
const { gfm } = require("turndown-plugin-gfm");

const SITE_URL = "https://www.satvikgupta.com";

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function createConverter(pageUrl) {
    const converter = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
    converter.use(gfm);
    converter.remove(["script", "style", "nav", "title"]);
    // These files are read as plain text, so Markdown escapes would only be noise.
    converter.escape = (text) => text;
    // Pandoc keeps the TeX source in span.math; leave it untouched.
    converter.addRule("math", {
        filter: (node) => node.nodeName === "SPAN" && node.classList.contains("math"),
        replacement: (_, node) => node.textContent,
    });
    // Relative links and images don't resolve in the shell: point them at the site.
    const absolute = (href) => {
        try { return new URL(href, pageUrl).href; } catch { return href; }
    };
    converter.addRule("image", {
        filter: "img",
        replacement: (_, node) => `[image: ${node.getAttribute("alt") || "figure"}](${absolute(node.getAttribute("src") || "")})`,
    });
    converter.addRule("link", {
        filter: (node) => node.nodeName === "A" && !!node.getAttribute("href"),
        replacement: (content, node) => `[${content}](${absolute(node.getAttribute("href"))})`,
    });
    return converter;
}

function convertPages(dir) {
    const files = {};
    for (const file of fs.readdirSync(path.join("web", dir)).sort()) {
        if (!file.endsWith(".html")) continue;
        const name = path.basename(file, ".html");
        const html = fs.readFileSync(path.join("web", dir, file), "utf8");
        const body = html.slice(html.indexOf("<body"), html.lastIndexOf("</body>"));
        files[`${name}.md`] = createConverter(`${SITE_URL}/${dir}/${name}`).turndown(body) + "\n";
    }
    return files;
}

const bullets = (items) => items.map((item) => `- ${item.trim()}`).join("\n");
const links = (items) => bullets(items.map(({ name, url }) => `${name}: ${url}`));

function section(title, body) {
    return body ? `\n## ${title}\n\n${body}\n` : "";
}

function workFile(job) {
    return `# ${job.role}, ${job.company}\n\n${job.start} - ${job.end}, ${job.location}\n\n${bullets(job.points)}\n`
        + section("Tech", job.techstack.join(", "))
        + section("Links", links(job.links || []));
}

function projectFile(project) {
    const about = [project.product, project.role, project.start && `${project.start} - ${project.end}`].filter(Boolean).join(", ");
    return `# ${project.name}\n\n${about ? about + "\n\n" : ""}${bullets(project.points)}\n`
        + section("Tech", project.techstack.join(", "))
        + section("Links", links(project.links || []));
}

function buildShellFiles(rawData, profileLinks) {
    // Numbered so that ls lists the most recent job first.
    const work = Object.fromEntries(rawData.workexp.map((job, i) =>
        [`${i + 1}-${slug(`${job.company.split(",")[0]} ${job.role}`)}.md`, workFile(job)]));
    const projects = Object.fromEntries(rawData.projects.map((project) =>
        [`${slug(project.name)}.md`, projectFile(project)]));
    const pdfs = fs.readdirSync("web/notes/pdfs").filter((file) => file.endsWith(".pdf")).sort();

    return {
        "README.md": `# ${rawData.name}

Software Engineer at Salesforce, building cloud dev environments on Kubernetes and AWS.

- work/         where I've worked
- projects/     things I've built
- notes/        my CS notes
- book-notes/   notes on books I've read
- links.md      GitHub, LinkedIn, resume

This is a real Linux kernel running in your browser tab, so nothing you do here
can break anything. Changes are gone when you close the tab.
`,
        "links.md": links([{ name: "Website", url: SITE_URL }, ...profileLinks.map(({ name, href }) => ({ name, url: href }))]) + "\n",
        work,
        projects,
        notes: { ...convertPages("notes"), "pdfs.md": links(pdfs.map((file) => ({ name: file, url: `${SITE_URL}/notes/pdfs/${file}` }))) + "\n" },
        "book-notes": convertPages("book-notes"),
    };
}

module.exports = { buildShellFiles };
