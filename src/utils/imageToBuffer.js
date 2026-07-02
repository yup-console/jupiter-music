/**
 * imageToBuffer.js
 * ----------------
 * Fetches a remote image URL and returns its raw Buffer.
 * Used by the per-guild bot profile commands to convert
 * image URLs / Discord attachments into the Buffer format
 * that discord.js's GuildMemberManager#editMe() expects.
 */

const https = require('https');
const http = require('http');

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB hard cap

const ALLOWED_MIME_PREFIXES = [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
];

/**
 * Fetch a URL and return { buffer, contentType }.
 * Throws a descriptive Error on failure.
 *
 * @param {string} url
 * @returns {Promise<{ buffer: Buffer, contentType: string }>}
 */
function fetchImageBuffer(url) {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const lib = parsedUrl.protocol === 'https:' ? https : http;

        const request = lib.get(url, { timeout: 10000 }, (res) => {
            // Follow one redirect
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return fetchImageBuffer(res.headers.location).then(resolve).catch(reject);
            }

            if (res.statusCode !== 200) {
                return reject(new Error(`HTTP ${res.statusCode} when fetching image.`));
            }

            const contentType = (res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
            if (!ALLOWED_MIME_PREFIXES.some(p => contentType.startsWith(p))) {
                return reject(new Error(`Unsupported content type: ${contentType}. Use PNG, JPG, GIF, or WEBP.`));
            }

            const chunks = [];
            let totalSize = 0;

            res.on('data', (chunk) => {
                totalSize += chunk.length;
                if (totalSize > MAX_SIZE_BYTES) {
                    request.destroy();
                    return reject(new Error('Image exceeds the 10 MB size limit.'));
                }
                chunks.push(chunk);
            });

            res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType }));
            res.on('error', reject);
        });

        request.on('error', reject);
        request.on('timeout', () => {
            request.destroy();
            reject(new Error('Image fetch timed out after 10 seconds.'));
        });
    });
}

/**
 * Validate that a string looks like a plausible image URL.
 * @param {string} url
 * @returns {boolean}
 */
function isValidImageUrl(url) {
    try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) return false;
        // Accept URLs with no extension (CDN URLs) or known image extensions
        const ext = parsed.pathname.split('.').pop().toLowerCase().split('?')[0];
        const knownExts = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
        // Allow if extension is known OR if it looks like a CDN path (no extension)
        return knownExts.includes(ext) || !ext.includes('.');
    } catch {
        return false;
    }
}

module.exports = { fetchImageBuffer, isValidImageUrl };
