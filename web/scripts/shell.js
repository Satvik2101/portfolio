// Live shell: boots a real Linux kernel (unkernel, WebAssembly) in the page and
// copies the site's content into the visitor's home folder. Nothing is
// downloaded until the visitor presses Start.

// The kernel and the Alpine image must come from the same unkernel release:
// upgrade both together, and update the image's hash. @taboot/distro-alpine is
// an unmodified copy of the release's alpine.erofs (GitHub releases send no CORS
// headers); the hash is the one in the release's distros.json, in base64.
const UNKERNEL_URL = "https://cdn.jsdelivr.net/npm/unkernel@0.3.0-261211-8c60aa6/dist/web.mjs";
const ALPINE_URL = "https://cdn.jsdelivr.net/npm/@taboot/distro-alpine@0.2.1/alpine.erofs";
const ALPINE_INTEGRITY = "sha256-Vi/lkDt4/2IcsGuonBagemLrlR+7rTooc5daCVQcKLw=";
const XTERM_URL = "https://cdn.jsdelivr.net/npm/@xterm/xterm@6.0.0/lib/xterm.mjs";
const FIT_URL = "https://cdn.jsdelivr.net/npm/@xterm/addon-fit@0.11.0/lib/addon-fit.mjs";
const WEB_LINKS_URL = "https://cdn.jsdelivr.net/npm/@xterm/addon-web-links@0.12.0/lib/addon-web-links.mjs";
const FILES_URL = new URL("./shell-files.json", import.meta.url);

const WELCOME = [
    "\x1b[1mWelcome!\x1b[0m This is a real Linux shell, running entirely in your browser.",
    "Try: \x1b[36mls\x1b[0m, \x1b[36mcat README.md\x1b[0m, \x1b[36mtree\x1b[0m, \x1b[36mless notes/CN.md\x1b[0m (q to quit)",
    "",
    "",
].join("\r\n");

const panel = document.getElementById("start-panel");
const startButton = document.getElementById("start");
const status = document.getElementById("status");

async function fetchFiles() {
    const response = await fetch(FILES_URL);
    if (!response.ok) throw new Error(`Could not load the files (HTTP ${response.status})`);
    return response.json();
}

// unkernel reads the image with range requests, which npm CDNs don't reliably
// answer, so download it whole (the browser caches it) and serve it from a blob.
async function fetchAlpine() {
    const response = await fetch(ALPINE_URL, { integrity: ALPINE_INTEGRITY });
    if (!response.ok) throw new Error(`Could not load Alpine Linux (HTTP ${response.status})`);
    return URL.createObjectURL(await response.blob());
}

async function createTerminal() {
    const [{ Terminal }, { FitAddon }, { WebLinksAddon }] = await Promise.all([
        import(XTERM_URL), import(FIT_URL), import(WEB_LINKS_URL),
    ]);
    const terminal = new Terminal({
        cursorBlink: true,
        fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
        fontSize: 14,
        theme: { background: "#1a1c1f", foreground: "#eeeeee", cursor: "#b6d9ff" },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.loadAddon(new WebLinksAddon());
    return { terminal, fit };
}

async function start() {
    startButton.disabled = true;
    status.textContent = "Starting...";
    let vm;
    let terminal;
    let alpine;

    try {
        const { checkSupport, createKernel } = await import(UNKERNEL_URL);
        const support = await checkSupport();
        if (!support.ok) {
            console.warn("unkernel is not supported here:", support.problems);
            startButton.hidden = true;
            status.textContent = "Sorry, this browser can't run the shell yet. It needs a recent Chrome, Edge, Firefox or Safari. The same content is on the pages linked below.";
            return;
        }

        const [files, image, ui] = await Promise.all([fetchFiles(), fetchAlpine(), createTerminal()]);
        alpine = image;
        terminal = ui.terminal;

        vm = await createKernel({ distro: alpine, mounts: { "/mnt/site": files } });
        const copy = await vm.exec("sh", ["-c", "rm -f ~/README && cp -r /mnt/site/. ~/"]);
        if (copy.exitCode !== 0) throw new Error(`Could not copy the files: ${copy.stderr}`);

        panel.hidden = true;
        terminal.open(document.getElementById("terminal"));
        ui.fit.fit();
        terminal.write(WELCOME);

        const shell = await vm.spawn(undefined, undefined, { cols: terminal.cols, rows: terminal.rows });
        shell.output.pipeTo(new WritableStream({
            write: (bytes) => new Promise((done) => terminal.write(bytes, done)),
        })).catch(() => { /* the shell has ended */ });
        const input = terminal.onData((data) => shell.write(data));
        const resize = terminal.onResize(({ cols, rows }) => shell.resize(cols, rows));
        const observer = new ResizeObserver(() => ui.fit.fit());
        observer.observe(document.getElementById("terminal"));
        terminal.focus();

        // "exit" ends the shell; "poweroff" ends the whole machine.
        await Promise.race([shell.ended, vm.exited]);
        observer.disconnect();
        input.dispose();
        resize.dispose();
        status.textContent = "The shell has ended.";
        startButton.textContent = "Start again";
    } catch (error) {
        console.error("Live shell failed:", error);
        status.textContent = "Something went wrong while starting the shell. The same content is on the pages linked below.";
        startButton.textContent = "Try again";
    }

    vm?.stop();
    terminal?.dispose();
    if (alpine) URL.revokeObjectURL(alpine);
    panel.hidden = false;
    startButton.disabled = false;
}

startButton.addEventListener("click", start);
