/**
 * Google Drive & Cloud Image Link Converter
 * Converts Google Drive, Dropbox, and web share links into direct image URLs
 * that can be displayed reliably without broken image (엑박) errors.
 */

export function extractGoogleDriveId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  // Check if it's a folder link (not a single file)
  if (trimmed.includes('/drive/folders/') || trimmed.includes('/folders/')) {
    return null;
  }

  // Pattern 1: /file/d/{id}
  const matchFileD = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  if (matchFileD && matchFileD[1]) {
    return matchFileD[1];
  }

  // Pattern 2: ?id={id} or &id={id}
  const matchIdParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (matchIdParam && matchIdParam[1]) {
    return matchIdParam[1];
  }

  // Pattern 3: /d/{id} (e.g. lh3.googleusercontent.com/d/{id} or drive.google.com/d/{id})
  const matchD = trimmed.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (matchD && matchD[1]) {
    return matchD[1];
  }

  // Pattern 4: Raw file ID directly pasted (typically 25-45 characters of alphanumeric, _ and -)
  if (/^[a-zA-Z0-9_-]{20,50}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function isGoogleDriveFolder(input: string): boolean {
  if (!input) return false;
  return input.includes('/drive/folders/') || input.includes('/folders/');
}

export function isGoogleDriveUrl(input: string): boolean {
  if (!input) return false;
  const trimmed = input.trim().toLowerCase();
  return (
    trimmed.includes('drive.google.com') ||
    trimmed.includes('docs.google.com') ||
    trimmed.includes('lh3.googleusercontent.com') ||
    extractGoogleDriveId(input) !== null
  );
}

/**
 * Returns the high-resolution direct image URL for a Google Drive file.
 * lh3.googleusercontent.com/d/{id} and drive.google.com/thumbnail provide global CDN distribution.
 */
export function toGoogleDriveDirectUrl(input: string): string {
  const fileId = extractGoogleDriveId(input);
  if (!fileId) return input;
  return `https://lh3.googleusercontent.com/d/${fileId}=s0`;
}

/**
 * Resolves any general image URL (thumbnails, floor plans, textures):
 * Handles Google Drive, Dropbox, Imgur, and trims invalid whitespace.
 */
export function resolveImageUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();

  // If already a data URI or local asset path, return immediately
  if (trimmed.startsWith('data:') || trimmed.startsWith('/') || trimmed.startsWith('./')) {
    return trimmed;
  }

  // 1. Google Drive conversion
  const gDriveId = extractGoogleDriveId(trimmed);
  if (gDriveId && (trimmed.includes('google.com') || trimmed.includes('googleusercontent.com') || /^[a-zA-Z0-9_-]{20,50}$/.test(trimmed))) {
    if (trimmed.includes('lh3.googleusercontent.com/d/') && trimmed.includes('=')) {
      return trimmed;
    }
    return `https://lh3.googleusercontent.com/d/${gDriveId}=s0`;
  }

  // 2. Dropbox conversion (replace dl=0 with raw=1 or dl=1)
  if (trimmed.includes('dropbox.com')) {
    let resolved = trimmed.replace('www.dropbox.com', 'dl.dropboxusercontent.com');
    if (resolved.includes('?dl=0')) {
      resolved = resolved.replace('?dl=0', '?raw=1');
    } else if (resolved.includes('&dl=0')) {
      resolved = resolved.replace('&dl=0', '&raw=1');
    } else if (!resolved.includes('raw=1') && !resolved.includes('dl=1')) {
      resolved += (resolved.includes('?') ? '&' : '?') + 'raw=1';
    }
    return resolved;
  }

  // 3. Imgur single-image page -> direct link
  if (/^https?:\/\/imgur\.com\/([a-zA-Z0-9]+)$/.test(trimmed)) {
    const match = trimmed.match(/^https?:\/\/imgur\.com\/([a-zA-Z0-9]+)$/);
    if (match && match[1]) {
      return `https://i.imgur.com/${match[1]}.jpg`;
    }
  }

  return trimmed;
}

/**
 * Resolves any panorama URL for VR Viewer
 */
export function resolvePanoramaUrl(url: string): string {
  return resolveImageUrl(url);
}
