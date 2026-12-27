import A from "@satvik2101/lucid/tags/A";
import Footer from "@satvik2101/lucid/tags/Footer";
import Time from "@satvik2101/lucid/tags/Time";

// Pages are generated in Node. Declared here because Node's types aren't installed.
declare const process: { env: { [key: string]: string | undefined } };

// Set by the Makefile, or by the deploy workflow in CI.
const commit = process.env.COMMIT_SHA;
// Read once, so that every page shows the same time.
const deployedAt = new Date().toISOString();

/** Shows the commit and deploy time. Renders nothing if COMMIT_SHA isn't set. */
class BuildFooter extends Footer {
    toString(): string {
        if (!commit) return "";

        this.class("build-footer").populate([
            "Commit ",
            new A(commit.slice(0, 7)).href(`https://github.com/Satvik2101/portfolio/commit/${commit}`),
            " · Deployed ",
            // e.g. 2026-01-31 09:30 UTC
            new Time(`${deployedAt.slice(0, 16).replace("T", " ")} UTC`).datetime(deployedAt)
        ]);
        return super.toString();
    }
}

export default BuildFooter;
