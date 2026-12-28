import {
  MAX_OUTPUT_IMAGE_DIMENSION,
  MAX_OUTPUT_JPEG_IMAGE_DIMENSION,
  PROJECT_CDN_DOMAIN
} from './constants';

/**
 * Merge transformation parameters from `a` and `b`, so that `b` parameters have higher priority.
 *
 * @param {string[]} a
 * @param {string[]} b
 * @returns {string[]}
 */
export function mergeParams(a: string[], b: string[]): string[] {
  const resultParams = [...a];

  for (let i = 0; i < b.length; i++) {
    const [userParam] = _parseUploadcareTransformationParam(b[i]);

    let hasBeenReplaced = false;
    for (let j = 0; j < resultParams.length; j++) {
      if (resultParams[j].startsWith(userParam)) {
        resultParams[j] = b[i];
        hasBeenReplaced = true;
        break;
      }
    }

    // If the param is new, just add it.
    if (!hasBeenReplaced) {
      resultParams.push(b[i]);
    }
  }

  return resultParams;
}

/**
 * Get requested image format from params, for example jpeg or auto.
 *
 * @param {string[]} userParams
 * @returns {string}
 */
export function getRequestedFormatFromParams(userParams: string[]): string {
  for (let i = 0; i < userParams.length; i++) {
    const [key, value] = _parseUploadcareTransformationParam(userParams[i]);

    if (key === 'format') {
      return value;
    }
  }

  return 'auto';
}

export function getExtension(filename: string): string {
  const [name] = filename.toLowerCase().split(/[?#]/);
  // Names can have several dots: Next.js turns `logo.svg` into `logo.1be6ab96.svg`.
  return name.split('.').slice(1).pop() ?? '';
}

export function getFilename(url: string): string {
  // The query may have slashes too, e.g. in the token of a signed URL.
  const [path] = url.split('?');
  return url.substring(1 + path.lastIndexOf('/'));
}

export function trimTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

export function convertToUploadcareQualityString(
  requestedQuality?: number
): string {
  // If any particular quality has not been requested, we use the smart quality mode.
  // zero quality is treated as no quality, so we use smart.
  // see https://nextjs.org/docs/api-reference/next/image#quality
  if (!requestedQuality) {
    return 'smart';
  }

  // Uploadcare doesn't support integer-based quality modificators,
  // so we need to map them onto uploadcare's equivalents
  const names = ['lightest', 'lighter', 'normal', 'better', 'best'];
  const intervals = [0, 38, 70, 80, 87, 100];
  const nameIdx = intervals.findIndex((min, idx) => {
    const max = intervals[idx + 1];
    return min <= requestedQuality && requestedQuality <= max;
  });
  return names[nameIdx];
}

/**
 * Get max resize width.
 *
 * Output image dimension is limited to 3000px,
 * but it can be increased by explicitly setting /format/jpeg/ through API params.
 *
 * @param {number} requestedWidth
 * @param {boolean} isForJpeg
 * @returns {number}
 */
export function getMaxResizeWidth(
  requestedWidth: number,
  isForJpeg = false
): number {
  const maxDimension = isForJpeg
    ? MAX_OUTPUT_JPEG_IMAGE_DIMENSION
    : MAX_OUTPUT_IMAGE_DIMENSION;
  return Math.min(Math.max(requestedWidth, 0), maxDimension);
}

export function generateDefaultProxyEndpoint(publicKey: string | null): string {
  return `https://${publicKey}.ucr.io`;
}

export function generateCustomProxyEndpoint(customProxyDomain: string): string {
  // v1.0.0 always added `.ucr.io`, so a bare name has to keep working.
  return customProxyDomain.includes('.')
    ? `https://${customProxyDomain}`
    : generateDefaultProxyEndpoint(customProxyDomain);
}

function isProtocolRelativeUrl(url: string): boolean {
  return url.startsWith('//');
}

export function isRelativeUrl(url: string): boolean {
  return url.startsWith('/') && !isProtocolRelativeUrl(url);
}

export function isCdnUrl(url: string, cdnDomain: string): boolean {
  if (isRelativeUrl(url)) {
    return false;
  }
  const { hostname } = new URL(url);
  return (
    hostname === cdnDomain.trim() || hostname.endsWith(`.${PROJECT_CDN_DOMAIN}`)
  );
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function parseUserParamsString(paramsString?: string): string[] {
  if (paramsString == null || paramsString === '') {
    return [];
  }

  const params = paramsString.split(',');

  return params.map((param) => param.trim());
}

export function isDotenvParamEmpty(param: string | null): boolean {
  return param == null || param.trim() === '';
}

export function isJpegExtension(extension: string): boolean {
  return ['jpg', 'jpeg'].includes(extension.toLowerCase());
}

function _parseUploadcareTransformationParam(param: string): string[] {
  return param.split('/');
}
