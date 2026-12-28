"use strict";

/**
 * Cache-Control for a file. max-age is for browsers, s-maxage for CloudFront.
 *
 * CloudFront keeps files for a year, so that it rarely has to ask S3: each
 * deploy invalidates the files it changes. Filenames aren't content-hashed and
 * browsers can't be invalidated, so they check with CloudFront on each request,
 * except for assets, which they may keep for a day.
 *
 * PR previews get no visitors, so CloudFront checks with S3 each time instead.
 * That way they don't need invalidations, which aren't free.
 */
function getCacheControl(file) {
    if (process.env.DEPLOY_PREFIX) return "public, max-age=0, must-revalidate";
    if (file.startsWith("assets/")) return "public, max-age=86400, s-maxage=31536000";
    return "public, max-age=0, s-maxage=31536000, must-revalidate";
}

module.exports = { getCacheControl };
