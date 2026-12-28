# Portfolio

This is the code for my website, hosted at [https://www.satvikgupta.com](https://www.satvikgupta.com).

I'm using S3 and CloudFront to host the website. The website is built using my own templating engine, [Lucid](https://github.com/Satvik2101/lucid). Lucid converts Typescript code to static HTML files, which are then uploaded to S3 using the AWS SDK (helpers/upload.js). 

This project contains a lot of scripts and tools that I use to manage my website. I've documented them below.

## lucid

Lucid is a templating engine that I built to generate static HTML files. It's written in Typescript, and is compiled to JS using tsc. It's best explained as a new way to write HTML. In this project, it is included as a node module.
As a very basic example, 

```html
<a href="www.google.com" target="_blank"> Google </a>
 ```

can be written as

```ts
new A().href("www.google.com").target("_blank").populate("Google")
```
 
For more information, see the [Lucid repo](https://www.github.com/Satvik2101/lucid).

## src

Contains the actual TypeScript code for the website. Each class represents an HTML element, and those elements can be nested to create a tree. The tree is then converted to a string, which is written to a file.

## build

Contains the compiled JS code for the [src](##src) and [lucid](##lucid) typescript files.

## web

Contains the static HTML files that are uploaded to S3. The files are generated using helpers/gen.js.

There are also other files that are generated in other ways, for example, all the HTML files in /web/notes. Those are generated using Pandoc, from a Markdown file. 

Also contains images, favicon, CSS files, etc. 

This is the only folder that is uploaded to S3, and everything in this folder is uploaded.

### Lucid playground

`/lucid-playground` lets visitors write Lucid code and see the result. It runs entirely in the browser: the page is `src/Lucid-Playground.ts`, the editor and output are in `web/scripts/lucid-playground.js`, and `web/scripts/lucid-runner.js` runs the code. The editor is Monaco, loaded from a CDN.

`gen.js` packs the installed version of Lucid into `web/scripts/lucid-package.json` (not committed), which the playground uses to run code and to provide autocomplete.

Visitors' code runs in sandboxed iframes. Never add `allow-same-origin` to them, as that would give the code access to the rest of the site.

### Live shell

`/shell` gives visitors a real Linux shell with my work, projects and notes as files. It runs entirely in the browser with [unkernel](https://github.com/pithings/unkernel): the page is `src/Shell.ts`, and `web/scripts/shell.js` boots the kernel and connects the terminal (xterm.js). Nothing is downloaded until the visitor presses Start.

`gen.js` writes the files to `web/scripts/shell-files.json` (not committed), built by `helpers/shell_files.js` from src/raw.json and the Markdown notes in `content/`.

`content/` holds the Markdown source of the notes. The HTML pages are generated from the same files, see [notes_gen.js](#notes_genjs).

The kernel, Alpine image and xterm.js are loaded from jsDelivr at pinned versions, so they aren't in our S3 bucket. The kernel and the Alpine image must come from the same unkernel release, so upgrade them together and update the image's hash in `shell.js`.

## helpers 

Contains helper scripts that do various things. 

### gen.js
Generates the HTML files from the built JS files, the data files for the playground and live shell, and sitemap.xml, which lists every page and PDF in web/.

To add a page, add it to `pages` in this file. Link to our own pages with relative URLs (`./notes`, not `/notes` or the full URL), so that the links also work in PR previews, which are served from `/PR-<number>/`. The Google Analytics tag is in `src/components/Analytics.ts`, which `PortfolioHead` includes.

Some pages show the commit ID and commit time in their footer (`src/components/BuildFooter.ts`). They come from `COMMIT_SHA` and `COMMIT_TIME`, which the Makefile reads from git unless they are already set. Without them, the footer is left out.

### manifest.js
Recursively goes through all the files in web/ and creates a manifest.json that has each file and a hash of it's contents and its cache rule (from `cache_control.js`). This manifest is later uploaded to S3. 
When doing an update of the website, we compare the remote manifest with the locally generated one to figure out which files need to be added, updated (and hence have their Cloudfront caches invalidated), or deleted.

### notes_gen.js

Generates the notes pages in `web/notes` and `web/book-notes` from the Markdown in `content/`. Pandoc (the `pandoc-wasm` npm package) converts the text, and `src/NotePage.ts` is the page around it. It runs as part of `make all`, and the HTML is not committed. `pandoc-wasm` is pinned to an exact version because newer Pandoc versions can change the output, so check the pages when upgrading it. The PDFs in `web/notes/pdfs` are not generated.

## upload.js

Compares build/manifest.json with the remote manifest stored on S3. 
For each file it figures out which are new, which are updated, and which have been deleted. 
New and updated files are uploaded to S3. Deleted files are deleted from S3. 
Updated files also have their Cloudfront caches invalidated. 

## CI/CD 

A GitHub action has been setup that deploys the website. 
The CI/CD flow assumes an AWS role with web identity. This role has access to make changes in the prod S3 bucket, as well as invalidate the Cloudfront caches associated with that bucket. 

For changes merged to the `staging` branch, they're deployed to a separate S3 bucket, which can be viewed at dev.satvikgupta.com. This bucket has a separate CF distribution. A different IAM role is used which doesn't have access to the prod bucket. 

Pull requests are deployed to the staging bucket too, as a full copy of the site under a `PR-<number>/` prefix. Each prefix has its own manifest, so later pushes only upload what changed. When a PR is merged or closed, `cleanup-pr.yml` deletes that prefix.

For other branches, the action can be triggered manually from the GH UI. All such actions will push to staging and not to prod.

## TODO

1. The AWS things, such as the buckets, CF distributions, and roles, should be present as Terraform in this repository. 
   1. This does come with a bootstrapping problem though.