import { ImageLoaderProps } from 'next/image.js';
import {
  joinModifiers,
  normalizeModifiers,
  tinyBuild,
  tinyParse
} from './cdn-url.js';
import {
  DEFAULT_CDN_DOMAIN,
  DEFAULT_PARAMS,
  NOT_PROCESSED_EXTENSIONS,
  MAX_OUTPUT_IMAGE_DIMENSION
} from './constants.js';
import {
  convertToUploadcareQualityString,
  generateCustomProxyEndpoint,
  generateDefaultProxyEndpoint,
  getExtension,
  getMaxResizeWidth,
  getRequestedFormatFromParams,
  isCdnUrl,
  isDotenvParamEmpty,
  isJpegExtension,
  isProduction,
  mergeParams,
  parseUserParamsString,
  trimTrailingSlash,
  isRelativeUrl
} from './helpers.js';

// Next.js calls the loader several times for every image.
let isBaseUrlWarningShown = false;

export function uploadcareLoader({
  src,
  width,
  quality
}: ImageLoaderProps): string {
  const publicKey = process.env.NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY || null;
  const userParamsString =
    process.env.NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS || '';
  const cdnDomain =
    process.env.NEXT_PUBLIC_UPLOADCARE_CUSTOM_CDN_DOMAIN || DEFAULT_CDN_DOMAIN;
  const customProxyDomain =
    process.env.NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN || null;
  const customProxyEndpoint = customProxyDomain
    ? generateCustomProxyEndpoint(customProxyDomain)
    : null;
  const proxyEndpoint =
    customProxyEndpoint || generateDefaultProxyEndpoint(publicKey);

  const basePath = trimTrailingSlash(
    process.env.NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL || ''
  );

  const proxy = trimTrailingSlash(proxyEndpoint);
  const isProductionMode = isProduction();
  const isImageOnCdn = isCdnUrl(src, cdnDomain);
  const isImageRelative = isRelativeUrl(src);

  // Development mode; not on CDN.
  if (!isProductionMode && !isImageOnCdn) {
    const isPublicKeySet = !isDotenvParamEmpty(publicKey);
    const isCustomProxyEndpointSet = !isDotenvParamEmpty(customProxyEndpoint);

    if (!isPublicKeySet && !isCustomProxyEndpointSet) {
      throw new Error(
        `Both NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY and NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN are not set. Please set either one.`
      );
    }

    if (isImageRelative) {
      return src;
    }
  }

  const extension = getExtension(src);

  // Some extensions are not processed by Uploadcare, e.g. SVG.
  if (NOT_PROCESSED_EXTENSIONS.includes(extension)) {
    return isImageRelative ? `${basePath}${src}` : src;
  }

  // Demo: https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/resize/300x/vercel.png

  const userParams = parseUserParamsString(userParamsString);
  const requestedFormat = getRequestedFormatFromParams(userParams);
  const qualityString = convertToUploadcareQualityString(quality);

  const isJpeg =
    requestedFormat === 'jpeg' ||
    (requestedFormat === 'auto' && !!extension && isJpegExtension(extension));
  const maxResizeWidth = getMaxResizeWidth(width, isJpeg);
  const forceJpeg = isJpeg && maxResizeWidth > MAX_OUTPUT_IMAGE_DIMENSION;

  const basicParams = DEFAULT_PARAMS.concat(
    `resize/${maxResizeWidth}x`,
    `quality/${qualityString}`
  );
  const formatOverrideParams = [
    `format/${forceJpeg ? 'jpeg' : requestedFormat}`
  ];
  const params = mergeParams(
    mergeParams(basicParams, userParams),
    formatOverrideParams
  );

  const modifiers = normalizeModifiers(params.join('/-/'));

  if (isImageOnCdn) {
    const file = tinyParse(src);
    return tinyBuild({
      ...file,
      modifiers: joinModifiers(file.modifiers, modifiers)
    });
  }

  // Production mode; local image.
  if (isProductionMode && isImageRelative) {
    const isBasePathSet = !isDotenvParamEmpty(basePath);

    // Return the relative url AS IS if the base path is not set.
    if (!isBasePathSet) {
      if (!isBaseUrlWarningShown) {
        isBaseUrlWarningShown = true;
        console.warn(
          'NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL is not set, so local images are served without optimization. See https://github.com/uploadcare/nextjs-loader#configuration'
        );
      }
      return src;
    }

    return `${proxy}/${modifiers}${basePath}${src}`;
  }

  return `${proxy}/${modifiers}${src}`;
}
