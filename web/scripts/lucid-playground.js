// The playground page: editor, autocomplete and output. Running the code is in lucid-runner.js.
import { createRunner, createSandbox } from "./lucid-runner.js";

const MONACO_URL = "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min";
const MONACO_LOADER_HASH = "sha384-pHG02SG8pId94Np3AbPmBEJ1yPqaH0IkJGLSNGXYmuGhkazT8Lr/57WYpbkGjJtu";
const PACKAGE = "@satvik2101/lucid";
const STORAGE_KEY = "lucid-playground-code";
const RUN_DELAY_MS = 400;

const STARTER_CODE = `import { Div, H1, Li, P, Style, Tag, Ul } from "@satvik2101/lucid";

const features = ["Typed attributes", "Reusable components", "Plain HTML output"];

// Components are just classes that extend a tag.
class FeatureList extends Tag {
    constructor(items: string[]) {
        super("section", [
            new P("What you get:"),
            new Ul(items.map(item => new Li(item)))
        ]);
    }
}

// Whatever you export as default gets rendered.
export default new Div([
    new Style(\`
        .card { font-family: sans-serif; padding: 1rem 2rem; }
        h1 { color: #405fdb; }
    \`),
    new H1("Hello from Lucid"),
    new FeatureList(features)
]).class("card");
`;

const byId = (id) => document.getElementById(id);

// Fills one of the boxes under the output, or hides it if there's nothing to show.
function showText(id, text) {
    byId(id).textContent = text;
    byId(id).hidden = !text;
}

/* === Loading === */

function loadMonaco() {
    // Browsers only start workers from the page's own site, so start a local one that loads Monaco's.
    const worker = new Blob([`
        self.MonacoEnvironment = { baseUrl: "${MONACO_URL}/" };
        importScripts("${MONACO_URL}/vs/base/worker/workerMain.js");
    `], { type: "text/javascript" });
    const workerUrl = URL.createObjectURL(worker);
    window.MonacoEnvironment = { getWorkerUrl: () => workerUrl };

    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `${MONACO_URL}/vs/loader.js`;
        script.integrity = MONACO_LOADER_HASH;
        script.crossOrigin = "anonymous";
        script.onerror = () => reject(new Error("Could not load the editor."));
        script.onload = () => {
            window.require.config({ paths: { vs: `${MONACO_URL}/vs` } });
            window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
        };
        document.head.append(script);
    });
}

async function loadLucid() {
    const response = await fetch("./scripts/lucid-package.json");
    if (!response.ok) throw new Error("Could not load Lucid.");
    return response.json();
}

/* === Editor === */

function configureTypeScript(monaco, types) {
    const ts = monaco.languages.typescript;
    ts.typescriptDefaults.setCompilerOptions({
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        moduleResolution: ts.ModuleResolutionKind.NodeJs,
        esModuleInterop: true,
        strict: true,
        // No DOM types: code runs in a worker, and they would bury Lucid's tags in autocomplete.
        lib: ["lib.es2022.d.ts"]
    });
    for (const [path, content] of Object.entries(types)) {
        ts.typescriptDefaults.addExtraLib(content, `file:///node_modules/${PACKAGE}/${path}`);
    }
    ts.typescriptDefaults.addExtraLib(
        `declare const console: Record<"log" | "info" | "warn" | "error" | "debug", (...values: any[]) => void>;`,
        "file:///console.d.ts"
    );
}

// TypeScript only suggests tags that are already imported. After "new" or "extends", suggest the
// others too, and import the chosen one on a new line at the top.
function suggestUnimportedTags(monaco, types) {
    const tags = [...types["index.d.ts"].matchAll(/default as (\w+)/g)].map(match => match[1]);

    monaco.languages.registerCompletionItemProvider("typescript", {
        provideCompletionItems(model, { lineNumber, column }) {
            const lineStart = model.getLineContent(lineNumber).slice(0, column - 1);
            if (!/\b(new|extends)\s+\w*$/.test(lineStart)) return { suggestions: [] };

            const imports = model.getValue().match(/import[^;]+?from/g)?.join(" ") ?? "";
            const imported = new Set(imports.match(/\w+/g));
            const { startColumn, endColumn } = model.getWordUntilPosition({ lineNumber, column });

            return {
                suggestions: tags.filter(tag => !imported.has(tag)).map(tag => ({
                    label: { label: tag, description: PACKAGE },
                    kind: monaco.languages.CompletionItemKind.Class,
                    insertText: tag,
                    range: new monaco.Range(lineNumber, startColumn, lineNumber, endColumn),
                    additionalTextEdits: [{
                        range: new monaco.Range(1, 1, 1, 1),
                        text: `import { ${tag} } from "${PACKAGE}";\n`
                    }]
                }))
            };
        }
    });
}

async function compile(monaco, model) {
    const uri = model.uri.toString();
    const getWorker = await monaco.languages.typescript.getTypeScriptWorker();
    const worker = await getWorker(model.uri);
    const [syntaxErrors, output] = await Promise.all([
        worker.getSyntacticDiagnostics(uri),
        worker.getEmitOutput(uri)
    ]);
    return {
        code: output.outputFiles[0].text,
        errors: syntaxErrors.map(({ start, messageText }) =>
            `Line ${model.getPositionAt(start).lineNumber}: ${messageText.messageText ?? messageText}`)
    };
}

function createEditors(monaco) {
    const getTheme = () => document.body.classList.contains("dark-mode") ? "vs-dark" : "vs";
    const options = {
        automaticLayout: true,
        fixedOverflowWidgets: true,
        fontSize: 13,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        theme: getTheme()
    };
    new MutationObserver(() => monaco.editor.setTheme(getTheme()))
        .observe(document.body, { attributeFilter: ["class"] });

    const code = localStorage.getItem(STORAGE_KEY) ?? STARTER_CODE;
    const model = monaco.editor.createModel(code, "typescript", monaco.Uri.parse("file:///playground.ts"));
    byId("editor").textContent = "";
    monaco.editor.create(byId("editor"), { ...options, model, ariaLabel: "Lucid code" });

    const htmlEditor = monaco.editor.create(byId("html-panel"), {
        ...options, language: "html", readOnly: true, wordWrap: "on", ariaLabel: "Generated HTML"
    });
    return { model, htmlEditor };
}

/* === Output === */

function initTabs() {
    const tabs = document.querySelectorAll('[role="tab"]');
    for (const tab of tabs) {
        tab.addEventListener("click", () => {
            for (const other of tabs) {
                other.setAttribute("aria-selected", String(other === tab));
                byId(other.getAttribute("aria-controls")).hidden = other !== tab;
            }
        });
    }
}

async function showFormattedHtml(htmlEditor, html) {
    htmlEditor.setValue(html);
    // Monaco won't format a read-only editor.
    htmlEditor.updateOptions({ readOnly: false });
    await htmlEditor.getAction("editor.action.formatDocument").run();
    htmlEditor.updateOptions({ readOnly: true });
}

async function start() {
    const [monaco, lucid] = await Promise.all([loadMonaco(), loadLucid()]);
    configureTypeScript(monaco, lucid.types);
    suggestUnimportedTags(monaco, lucid.types);
    const { model, htmlEditor } = createEditors(monaco);

    const preview = createSandbox("Rendered output");
    byId("preview-panel").append(preview);

    let currentRun = 0; // Goes up on every edit, so results from older code can be ignored.
    let logs = [];

    const execute = await createRunner(lucid.js, (message) => {
        if (message.id !== currentRun) return;
        if (message.type === "log") {
            logs.push(message.text);
            showText("console", logs.join("\n"));
        } else if (message.type === "error") {
            showText("error", message.message);
        } else {
            showText("error", "");
            preview.srcdoc = message.html;
            showFormattedHtml(htmlEditor, message.html);
        }
    });

    async function run() {
        const id = currentRun;
        const { code, errors } = await compile(monaco, model);
        if (id !== currentRun) return;

        logs = [];
        showText("console", "");
        if (errors.length > 0) {
            showText("error", errors.join("\n"));
        } else {
            execute(id, code);
        }
    }

    let timer;
    model.onDidChangeContent(() => {
        currentRun++;
        localStorage.setItem(STORAGE_KEY, model.getValue());
        clearTimeout(timer);
        timer = setTimeout(run, RUN_DELAY_MS);
    });

    byId("reset").addEventListener("click", () => {
        // An edit rather than setValue, so that undo brings the old code back.
        model.pushEditOperations([], [{ range: model.getFullModelRange(), text: STARTER_CODE }], () => null);
    });

    await run();
}

initTabs();
start().catch((error) => {
    console.error(error);
    byId("editor").textContent = "";
    showText("error", "The playground could not load. Check your connection and refresh the page.");
});
