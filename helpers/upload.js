"use strict";

const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectsCommand } = require("@aws-sdk/client-s3");
const { CloudFrontClient, CreateInvalidationCommand } = require("@aws-sdk/client-cloudfront");
const { readFile } = require("fs/promises");
const fs = require("fs");
const path = require("path");

// Configuration
const BUCKET = process.env.S3_BUCKET;
const CLOUDFRONT_DISTRIBUTION_ID = process.env.CLOUDFRONT_DISTRIBUTION_ID;
const DEPLOY_PREFIX = process.env.DEPLOY_PREFIX || "";
const MANIFEST_KEY = DEPLOY_PREFIX
    ? `${DEPLOY_PREFIX}/manifest.json`
    : "manifest.json";
const LOCAL_MANIFEST_PATH = "build/manifest.json";
const LOCAL_ROOT = "web";
const AWS_REGION = "ap-south-1";


// AWS Clients
const s3 = new S3Client({
    region: AWS_REGION,
    endpoint: `https://s3.${AWS_REGION}.amazonaws.com`
});

const cloudfront = new CloudFrontClient({ region: "us-east-1" }); // CloudFront is global

// Content type mapping
const CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.xml': 'text/xml; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.ics': 'text/calendar; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.pdf': 'application/pdf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm'
};

// Set when anything fails, so we skip the manifest upload and exit non-zero.
let failed = false;

/**
 * Validate required environment variables
 */
function validateEnvironment() {
    if (!BUCKET || BUCKET.length === 0 || !CLOUDFRONT_DISTRIBUTION_ID || CLOUDFRONT_DISTRIBUTION_ID.length === 0) {
        console.error("Bucket ID and CloudFront Distribution ID must be provided");
        process.exit(1);
    }
}

/**
 * Get remote manifest from S3
 */
async function getRemoteManifest(key = MANIFEST_KEY) {
    try {
        const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
        const { Body } = await s3.send(command);
        const bytes = await Body.transformToByteArray();
        return JSON.parse(Buffer.from(bytes).toString("utf-8"));
    } catch (error) {
        if (error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) {
            console.warn(`Remote manifest not found (key: ${key}) — returning empty object.`);
            return {};
        }
        console.error("Failed to get remote manifest:", error);
        process.exit(1);
    }
}

/**
 * Compare local and remote manifests
 */
async function compareManifests() {
    const local = JSON.parse(await readFile(LOCAL_MANIFEST_PATH, "utf-8"));
    const remote = await getRemoteManifest();

    // For PRs, compare built files against main's manifest.
    const main = DEPLOY_PREFIX
        ? await getRemoteManifest("manifest.json")
        : remote;

    const upload = { new: [], changed: [] };
    const toDelete = [];
    const keep = [];
    const reusedAssets = [];

    for (const [file, hash] of Object.entries(local)) {
        if (DEPLOY_PREFIX && file.startsWith("assets/") && main[file] === hash) {
            reusedAssets.push(file);
        } else if (!(file in remote)) {
            upload.new.push(file);
        } else if (remote[file] !== hash || (DEPLOY_PREFIX && /\.(html|css)$/.test(file))) {
            // PR pages are always uploaded again: which assets they take from
            // the main deployment can change even if the page itself doesn't.
            upload.changed.push(file);
        } else {
            keep.push(file);
        }
    }

    for (const file of Object.keys(remote)) {
        if (!(file in local)) {
            toDelete.push(file);
        }
    }

    return { upload, delete: toDelete, keep, reusedAssets };
}

/**
 * Get content type for a file
 */
function getContentType(file) {
    const extension = path.extname(file).toLowerCase();
    return CONTENT_TYPES[extension] || "application/octet-stream";
}

/**
 * Cache-Control for a file. Filenames aren't content-hashed, so nothing is
 * immutable: pages/scripts/styles are revalidated on each request, while
 * static assets may be cached for a day (changed ones are invalidated in
 * CloudFront; browsers pick them up within the max-age).
 */
function getCacheControl(file) {
    if (file.startsWith("assets/")) {
        return "public, max-age=86400";
    }
    return "public, max-age=0, must-revalidate";
}

/**
 * Convert file path to S3 key (remove .html extension)
 */
function getS3Key(file) {
    const key = file.endsWith(".html") ? file.slice(0, -5) : file;
    return DEPLOY_PREFIX ? `${DEPLOY_PREFIX}/${key}` : key;
}

/**
 * Upload files to S3
 */
async function uploadToS3(compareResults) {
    const { upload, delete: toDelete, reusedAssets } = compareResults;
    console.log("Upload plan:", compareResults);

    const filesToUpload = [...upload.new, ...upload.changed];

    for (const file of filesToUpload) {
        const filePath = path.join(LOCAL_ROOT, file);
        let body = await readFile(filePath);

        // Point references to unchanged assets at their main-deployment objects.
        if (DEPLOY_PREFIX && reusedAssets.length > 0 &&
            /\.(html|css)$/.test(file)) {
            let content = body.toString("utf-8");

            for (const asset of reusedAssets) {
                const escaped = asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                content = content.replace(
                    new RegExp(`(["'(])(?:\\.{1,2}\\/)*${escaped.replace(/\//g, "\\/")}(?=["')?#])`, "g"),
                    `$1/${asset}`
                );
            }

            body = content;
        }

        const keys = [getS3Key(file)];
        // CloudFront only serves index for "/" at the root of the site, so
        // upload a PR's homepage as "PR-<number>/" too.
        if (DEPLOY_PREFIX && file === "index.html") {
            keys.push(`${DEPLOY_PREFIX}/`);
        }

        for (const key of keys) {
            const putCommand = new PutObjectCommand({
                Bucket: BUCKET,
                Key: key,
                Body: body,
                ContentType: getContentType(file),
                CacheControl: getCacheControl(file),
            });

            try {
                await s3.send(putCommand);
                console.log(`Uploaded: ${filePath} → ${key}`);
            } catch (error) {
                console.error(`Failed to upload ${file}:`, error);
                failed = true;
            }
        }
    }

    // Delete files that no longer exist locally
    if (toDelete.length > 0) {
        await deleteFromS3(toDelete);
    }

    // Only publish the manifest if everything succeeded; otherwise the next
    // run would think the failed files are already deployed.
    if (failed) {
        console.error("Skipping manifest upload because of earlier failures.");
        return;
    }

    // Upload the manifest file, without the assets that weren't uploaded
    try {
        const manifest = JSON.parse(await readFile(LOCAL_MANIFEST_PATH, "utf-8"));
        for (const asset of reusedAssets) delete manifest[asset];
        const manifestCommand = new PutObjectCommand({
            Bucket: BUCKET,
            Key: MANIFEST_KEY,
            Body: JSON.stringify(manifest, null, 2),
            ContentType: "application/json",
            CacheControl: "no-store",
        });

        await s3.send(manifestCommand);
        console.log(`Uploaded: ${LOCAL_MANIFEST_PATH} → ${MANIFEST_KEY}`);
    } catch (error) {
        console.error(`Failed to upload manifest:`, error);
        failed = true;
    }
}

/**
 * Delete files from S3
 */
async function deleteFromS3(filesToDelete) {
    const BATCH_SIZE = 1000; // S3 DeleteObjects limit

    for (let i = 0; i < filesToDelete.length; i += BATCH_SIZE) {
        const batch = filesToDelete.slice(i, i + BATCH_SIZE);
        const deleteParams = {
            Bucket: BUCKET,
            Delete: {
                Objects: batch.map(file => ({ Key: getS3Key(file) })),
                Quiet: false,
            },
        };

        try {
            const result = await s3.send(new DeleteObjectsCommand(deleteParams));
            console.log("Deleted:", (result.Deleted || []).map(obj => obj.Key));

            if (result.Errors && result.Errors.length) {
                console.error("Delete errors:", result.Errors);
                failed = true;
            }
        } catch (error) {
            console.error("Batch delete failed:", error);
            failed = true;
        }
    }
}

/**
 * CloudFront paths to invalidate for a file: its S3 key, plus the directory
 * path (e.g. "/" or "/notes/") when it is an index page, since those are
 * requested without the "index" suffix.
 */
function getInvalidationPaths(file) {
    const key = getS3Key(file);
    const paths = ["/" + key];
    if (path.posix.basename(key) === "index") {
        const dir = path.posix.dirname(key);
        paths.push(dir === "." ? "/" : `/${dir}/`);
    }
    return paths;
}

/**
 * Invalidate changed, new and deleted files in CloudFront
 * (new ones may have a cached 404; deleted ones would otherwise keep being served).
 */
async function invalidateChangedFiles(compareResults) {
    const files = [
        ...compareResults.upload.changed,
        ...compareResults.upload.new,
        ...compareResults.delete,
    ];

    if (files.length === 0) {
        console.log("No files to invalidate.");
        return;
    }

    let paths = [...new Set(files.flatMap(getInvalidationPaths))];
    // CloudFront allows at most 3000 paths per invalidation request.
    if (paths.length > 3000) {
        paths = [DEPLOY_PREFIX ? `/${DEPLOY_PREFIX}/*` : "/*"];
    }
    console.log("Invalidating paths:", paths);

    const command = new CreateInvalidationCommand({
        DistributionId: CLOUDFRONT_DISTRIBUTION_ID,
        InvalidationBatch: {
            CallerReference: `invalidate-${Date.now()}`,
            Paths: {
                Quantity: paths.length,
                Items: paths,
            },
        },
    });

    try {
        const result = await cloudfront.send(command);
        console.log("CloudFront invalidation created:", result.Invalidation.Id);
    } catch (error) {
        console.error("Failed to create CloudFront invalidation:", error);
        failed = true;
    }
}

/**
 * Main upload function
 */
async function upload() {
    try {
        console.log("Starting upload process...");

        validateEnvironment();

        const compareResults = await compareManifests();
        await uploadToS3(compareResults);
        await invalidateChangedFiles(compareResults);

        if (failed) {
            console.error("Upload process finished with errors.");
            process.exit(1);
        }

        console.log("Upload process completed successfully!");
    } catch (error) {
        console.error("Upload process failed:", error);
        process.exit(1);
    }
}

// Run the upload
upload();
