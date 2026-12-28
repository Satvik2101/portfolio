"use strict";

// Builds the file tree visitors see in the live shell's home folder (/shell),
// from src/raw.json and the Markdown notes in content/. Returned as nested objects: a
// string is a file's content, an object is a folder.

const fs = require("fs");
const path = require("path");
const rawData = require("../build/raw.json");
const { ProfileLinksData } = require("../build/components/ProfileLinks");

const SITE_URL = "https://www.satvikgupta.com";

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// The notes' image paths and Pandoc width settings only make sense on the site.
const forShell = (markdown) => markdown
    .replaceAll("](../assets/", `](${SITE_URL}/assets/`)
    .replace(/\)\{width=[^}]*\}/g, ")");

function readNotes(dir) {
    const folder = path.join("content", dir);
    const files = fs.readdirSync(folder).filter((file) => file.endsWith(".md")).sort();
    return Object.fromEntries(files.map((file) => [file, forShell(fs.readFileSync(path.join(folder, file), "utf8"))]));
}

const bullets = (items) => items.map((item) => `- ${item.trim()}`).join("\n");
// Links to our own pages are relative, but the terminal needs full URLs.
const links = (items) => bullets(items.map(({ name, url }) => `${name}: ${new URL(url, SITE_URL)}`));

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

function buildShellFiles() {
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
- links.md      GitHub, LinkedIn, resume, email

This is a real Linux kernel running in your browser tab, so nothing you do here
can break anything. Changes are gone when you close the tab.
`,
        "links.md": links([{ name: "Website", url: SITE_URL }, ...ProfileLinksData.map(({ name, href }) => ({ name, url: href }))]) + "\n",
        work,
        projects,
        notes: { ...readNotes("notes"), "pdfs.md": links(pdfs.map((file) => ({ name: file, url: `${SITE_URL}/notes/pdfs/${file}` }))) + "\n" },
        "book-notes": readNotes("book-notes"),
    };
}

module.exports = { buildShellFiles };
