import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { getCorsCandidateUrls } from '../services/animeAggregator';

function sanitizeSegment(str = '') {
  return str
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function getExtensionFromAsset(asset, mimeType = '') {
  if (mimeType) {
    if (mimeType.includes('mp4')) return 'mp4';
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('gif')) return 'gif';
    if (mimeType.includes('png')) return 'png';
    if (mimeType.includes('webp')) return 'webp';
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
  }
  if (asset.ext) return asset.ext.toLowerCase();
  const urlPath = (asset.fullUrl || '').split('?')[0];
  const extMatch = urlPath.match(/\.([a-zA-Z0-9]{3,4})$/);
  return extMatch ? extMatch[1].toLowerCase() : 'jpg';
}

export function buildAssetFilename(asset, extOverride = null) {
  const series = sanitizeSegment(asset.series || asset.sourceApi || 'Anime');
  const title = sanitizeSegment(asset.title || asset.id || 'Asset');
  const resLabel = `${asset.width || 1920}x${asset.height || 1080}`;
  const ext = extOverride || getExtensionFromAsset(asset);
  return `OtakuVault_${series}_${title}_${resLabel}.${ext}`;
}

/**
 * Fetches the real remote binary Blob for an asset, trying direct fetch first
 * and falling back through CORS proxy relays if blocked by third-party headers.
 */
export async function fetchAssetBinaryBlob(asset) {
  if (asset.uploadedBlob) {
    return {
      blob: asset.uploadedBlob,
      ext: getExtensionFromAsset(asset, asset.uploadedBlob.type),
    };
  }

  const urlsToTry = Array.from(
    new Set([asset.fullUrl, asset.thumbUrl].filter(Boolean))
  );

  for (const targetUrl of urlsToTry) {
    if (targetUrl.startsWith('data:') || targetUrl.startsWith('blob:')) {
      const res = await fetch(targetUrl);
      const blob = await res.blob();
      return { blob, ext: getExtensionFromAsset(asset, blob.type) };
    }

    const candidates = getCorsCandidateUrls(targetUrl, true);
    for (const candidateUrl of candidates) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 14000);
        const res = await fetch(candidateUrl, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) continue;

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html')) continue;

        const blob = await res.blob();
        if (blob.size < 256) continue;
        return {
          blob,
          ext: getExtensionFromAsset(asset, blob.type || contentType),
        };
      } catch {
        // Try next CORS candidate
      }
    }
  }

  return null;
}

/**
 * Triggers a real browser download of the asset's original remote image/video file.
 * Falls back to a direct anchor trigger if third-party CDN blocks XHR/fetch CORS.
 */
export async function downloadSingleAsset(asset) {
  const result = await fetchAssetBinaryBlob(asset);
  if (result?.blob) {
    const filename = buildAssetFilename(asset, result.ext);
    saveAs(result.blob, filename);
    return { filename, method: 'blob' };
  }

  // Fallback direct anchor download when remote CDN disallows proxy/fetch
  const fallbackUrl = asset.fullUrl || asset.thumbUrl;
  const filename = buildAssetFilename(asset);
  const anchor = document.createElement('a');
  anchor.href = fallbackUrl;
  anchor.download = filename;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return { filename, method: 'direct-link' };
}

/**
 * Fetches real binary blobs for multiple assets and bundles them into a downloadable .zip
 * alongside a credits.txt manifest containing source URLs, series, and tags.
 */
export async function exportAssetsAsZip(archiveName, assets, onProgress) {
  if (!assets || assets.length === 0) {
    throw new Error('No assets selected for ZIP export.');
  }

  const zip = new JSZip();
  const folder = zip.folder('assets');

  const manifestLines = [
    '====================================================================',
    '  OTAKUVAULT (オタク蔵) — REAL MEDIA ARCHIVE MANIFEST',
    `  Collection: ${archiveName}`,
    `  Exported:   ${new Date().toISOString()}`,
    `  Item Count: ${assets.length}`,
    '====================================================================',
    '',
  ];

  let packagedCount = 0;

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    if (onProgress) onProgress(Math.round(((i + 0.35) / assets.length) * 90));

    let fetched = null;
    try {
      fetched = await fetchAssetBinaryBlob(asset);
    } catch {
      fetched = null;
    }

    const filename = buildAssetFilename(asset, fetched?.ext);
    if (fetched?.blob) {
      folder.file(filename, fetched.blob);
      packagedCount += 1;
    }

    manifestLines.push(
      `[${String(i + 1).padStart(2, '0')}] ${asset.title}`,
      `     Source API:  ${asset.sourceApi || 'Community Upload'}`,
      `     Series:      ${asset.series || 'Anime'} (${asset.studio || 'Archive'})`,
      `     Category:    ${asset.category} • ${asset.aspectRatio}`,
      `     Resolution:  ${asset.width} x ${asset.height} (${asset.format})`,
      `     Origin URL:  ${asset.sourceUrl || asset.fullUrl || 'Local Upload'}`,
      `     Media URL:   ${asset.fullUrl || 'Local Upload'}`,
      `     Tags:        ${(asset.tags || []).slice(0, 12).join(', ')}`,
      `     Status:      ${fetched?.blob ? `Bundled -> assets/${filename}` : 'Skipped (CDN blocked binary fetch; use Media URL above)'}`,
      ''
    );
  }

  zip.file('credits.txt', manifestLines.join('\n'));
  if (onProgress) onProgress(95);

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 5 },
  });

  const safeArchive = sanitizeSegment(archiveName) || 'Vault_Board';
  const zipFilename = `OtakuVault_${safeArchive}_Archive.zip`;
  saveAs(zipBlob, zipFilename);

  if (onProgress) onProgress(100);
  return { zipFilename, packagedCount, totalCount: assets.length };
}
