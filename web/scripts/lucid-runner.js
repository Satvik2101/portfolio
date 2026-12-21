// Runs visitors' code. The page posts it to a hidden sandboxed iframe, which starts a Web Worker:
//   page -> iframe -> worker   { id, job: { code, files } }
//   page <- iframe <- worker   { id, type: "log" | "result" | "error", ... }

const TIMEOUT_MS = 3000;

// SECURITY: visitors' code runs in these iframes. Never add "allow-same-origin" to the sandbox:
// without it the browser treats them as a separate site, with no access to this one's pages or storage.
export function createSandbox(title) {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.title = title;
    return iframe;
}

// Resolves to a function that runs compiled code. `files` is Lucid's source, by path.
export function createRunner(files, onMessage) {
    const iframe = createSandbox("Code runner");
    iframe.hidden = true;
    // The iframe can't load scripts from this site, so its code (and the worker's) is passed as text.
    iframe.srcdoc = `<script>(${iframeMain})(${JSON.stringify(`(${workerMain})()`)}, ${TIMEOUT_MS})</script>`;

    return new Promise((resolve) => {
        window.addEventListener("message", ({ source, data }) => {
            if (source !== iframe.contentWindow) return;
            if (data.type === "ready") {
                resolve((id, code) => source.postMessage({ id, job: { code, files } }, "*"));
            } else {
                onMessage(data);
            }
        });
        document.body.append(iframe);
    });
}

// Runs in the iframe: starts a worker per run, and stops it if it takes too long.
// Passed as text, so it can't use anything else from this file.
function iframeMain(workerSource, timeoutMs) {
    const workerUrl = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
    let worker;
    let timer;

    function stop() {
        clearTimeout(timer);
        worker?.terminate();
    }

    window.addEventListener("message", ({ source, data: { id, job } }) => {
        if (source !== parent) return;
        stop();

        function reply(message) {
            if (message.type !== "log") stop();
            parent.postMessage({ ...message, id }, "*");
        }

        worker = new Worker(workerUrl);
        worker.onmessage = ({ data }) => reply(data);
        worker.onerror = ({ message }) => reply({ type: "error", message });
        worker.postMessage(job);
        timer = setTimeout(() => reply({
            type: "error",
            message: `Stopped: the code ran for more than ${timeoutMs / 1000} seconds. Is there an infinite loop?`
        }), timeoutMs);
    });

    parent.postMessage({ type: "ready" }, "*");
}

// Runs in the worker: executes the code and sends back the HTML. Also passed as text.
function workerMain() {
    const PACKAGE = "@satvik2101/lucid";
    const MAX_LOGS = 200;

    self.onmessage = ({ data: { code, files } }) => {
        const loaded = {};

        // A minimal require(): "@satvik2101/lucid/tags/A" and Lucid's own "../tags/A" both load tags/A.js.
        function load(request, from = "") {
            const path = request === PACKAGE ? "/index" : request.replace(PACKAGE, "");
            const file = new URL(path + ".js", "file:///" + from).pathname.slice(1);
            if (!files[file]) throw new Error(`Cannot import "${request}". Only ${PACKAGE} is available here.`);
            return loaded[file] ?? execute(files[file], file);
        }

        function execute(source, file) {
            const module = { exports: {} };
            if (file) loaded[file] = module.exports;
            new Function("require", "module", "exports", source)(
                (request) => load(request, file), module, module.exports
            );
            return module.exports;
        }

        const { Tag } = load(PACKAGE);

        function render(value) {
            if (typeof value === "string" || value instanceof Tag) return value.toString();
            if (Array.isArray(value)) return value.map(render).join("");
            if (value?.prototype instanceof Tag) return new value().toString();
            throw new Error('Nothing to render. Export a tag as default, e.g. export default new H1("Hi");');
        }

        function format(value) {
            const isPlainData = typeof value === "object" && !(value instanceof Tag || value instanceof Error);
            return isPlainData ? JSON.stringify(value, null, 2) : String(value);
        }

        let logCount = 0;
        console.log = console.info = console.warn = console.error = console.debug = (...values) => {
            if (++logCount > MAX_LOGS) return;
            postMessage({ type: "log", text: values.map(format).join(" ") });
        };

        try {
            postMessage({ type: "result", html: render(execute(code).default) });
        } catch (error) {
            postMessage({ type: "error", message: String(error).replace(/^Error: /, "") });
        }
    };
}
