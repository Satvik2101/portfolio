import A from "@satvik2101/lucid/tags/A";
import Footer from "@satvik2101/lucid/tags/Footer";
import Time from "@satvik2101/lucid/tags/Time";

// Pages are generated in Node. Declared here because Node's types aren't installed.
declare const process: { env: { [key: string]: string | undefined } };

// Set by the Makefile. In CI, the deploy workflow sets COMMIT_SHA.
const { COMMIT_SHA: commit, COMMIT_TIME: commitTime } = process.env;

/** Shows the commit and its time. Renders nothing if either isn't set. */
class BuildFooter extends Footer {
    toString(): string {
        if (!commit || !commitTime) return "";

        const iso = new Date(commitTime).toISOString();

        this.class("build-footer").populate([
            "Commit ",
            new A(commit.slice(0, 7)).href(`https://github.com/Satvik2101/portfolio/commit/${commit}`),
            " · ",
            // e.g. 2026-01-31 09:30 UTC
            new Time(`${iso.slice(0, 16).replace("T", " ")} UTC`).datetime(iso)
        ]);
        return super.toString();
    }
}

export default BuildFooter;
