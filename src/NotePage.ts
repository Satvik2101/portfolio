import Tag from "@satvik2101/lucid/utils/Tag";
import EnhancedDiv from "@satvik2101/lucid/utils/EnhancedDiv";
import SimpleAnchor from "@satvik2101/lucid/utils/SimpleAnchor";
import { H1, Head, Header, Link, Meta, Nav, P, Script, Style, Title } from "@satvik2101/lucid";
import analytics from "./components/Analytics";

const AUTHOR = "Satvik Gupta";
const MATHJAX_URL = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml-full.js";

const BASE_STYLES = `
code { white-space: pre-wrap; }
.display.math { display: block; text-align: center; margin: 0.5rem auto; }
`;
const BOOK_NOTE_STYLES = `ul { list-style: disc !important; }\n`;

interface NotePageProps {
    title: string;
    stylesheet: string;
    // HTML that Pandoc generated from the note's Markdown.
    body: string;
    // Course notes only: a sidebar with the contents list and a link to the PDF.
    // These pages also load MathJax.
    sidebar?: { contents: string, pdfUrl: string };
}

// The page around a note. helpers/notes_gen.js renders one for each file in content/.
class NotePage extends Tag {
    constructor({ title, stylesheet, body, sidebar }: NotePageProps) {
        super("html", [
            new Head([
                new Meta().charset("utf-8"),
                new Meta().name("viewport").content("width=device-width, initial-scale=1.0, user-scalable=yes"),
                new Meta().name("author").content(AUTHOR),
                new Title(title),
                new Style(sidebar ? BASE_STYLES : BASE_STYLES + BOOK_NOTE_STYLES),
                new Link().rel("stylesheet").href(stylesheet),
                sidebar ? new Script().src(MATHJAX_URL) : "",
                ...analytics(),
            ]),
            new Tag("body", [
                new Header([
                    new H1(title).class("title"),
                    new P(AUTHOR).class("author"),
                ]).id("title-block-header"),
                ...(sidebar ? [
                    new EnhancedDiv({
                        id: "container",
                        children: [
                            new Nav([
                                new EnhancedDiv({
                                    class: "pdf_link_container",
                                    children: new SimpleAnchor({ href: sidebar.pdfUrl, linkText: "Download as PDF" }).class("pdf_link"),
                                }),
                                sidebar.contents,
                            ]).id("TOC").role("doc-toc"),
                            new EnhancedDiv({ id: "data", children: body }),
                        ],
                    }),
                ] : [body]),
            ]),
        ], sidebar ? { lang: "en", ontouchmove: "" } : { lang: "en" });
    }

    getStart(): string {
        return `<!DOCTYPE html>` + "\n" + super.getStart();
    }
}

export default NotePage;
