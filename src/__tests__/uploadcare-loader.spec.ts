import { cleanup } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { uploadcareLoader } from '../utils/loader.js';
import { addEnvVar, removeEnvVar } from './utils/index.js';

describe('uploadcareLoader', () => {
  beforeEach(() => {
    cleanup();
  });

  test("The loader returns relative 'src' AS IS in Development environment", () => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const src = '/relative/image.jpg';

    const result = uploadcareLoader({
      src,
      width: 0,
      quality: 80
    });

    expect(result).toEqual(src);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test("The loader builds up a relative 'src' to the absolute URL and passes it to the proxy in Production environment", () => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');
    addEnvVar('NODE_ENV', 'production');

    // When the base path is not set through env vars.

    const src = '/relative/image.jpg';

    let result = uploadcareLoader({
      src,
      width: 0,
      quality: 80
    });

    expect(result).toEqual(src);

    // When the base path is set through env vars.

    const basePath = 'https://example.com';
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL', basePath);

    result = uploadcareLoader({
      src,
      width: 0,
      quality: 80
    });

    expect(result).toEqual(
      `https://test-public-key.ucr.io/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/0x/-/quality/normal/${basePath}${src}`
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL');
    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
    removeEnvVar('NODE_ENV');
  });

  test('The loader warns about a missing base URL once, not for every image', async () => {
    addEnvVar('NODE_ENV', 'production');

    // Other tests may have caused the warning already, so load the module anew.
    vi.resetModules();
    const loader = await import('../utils/loader.js');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    for (const src of ['/first.jpg', '/first.jpg', '/second.jpg']) {
      expect(loader.uploadcareLoader({ src, width: 500 })).toBe(src);
    }

    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
    removeEnvVar('NODE_ENV');
  });

  test('The loader requires either a public key or a custom proxy domain', () => {
    const errorMessage =
      'Both NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY and NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN are not set. Please set either one.';

    // 1. The custom proxy domain and public key are not set.

    const t = () => {
      uploadcareLoader({
        src: 'https://example.com',
        width: 0,
        quality: 80
      });
    };
    expect(t).toThrow(errorMessage);

    // 2. The public key is set and the custom proxy domain is not set.

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    expect(t).not.toThrow(errorMessage);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');

    // 3. The custom proxy domain is set and the public key is not set.

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN',
      'https://proxy.example.com'
    );

    expect(t).not.toThrow(errorMessage);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN');
  });

  test('The loader parses user paramters properly', () => {
    const src = 'https://example.com/image.jpg';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    // No custom parameters.

    let result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/https://example.com/image.jpg'
    );

    // Override default params, including resize and quality.

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS',
      'format/jpg, stretch/on, progressive/no, resize/1x, quality/smart_retina'
    );

    result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/jpg/-/stretch/on/-/progressive/no/-/resize/1x/-/quality/smart_retina/https://example.com/image.jpg'
    );

    // Add a new parameter (no defaults).

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS',
      'new/parameter'
    );

    result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/-/new/parameter/https://example.com/image.jpg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS');
  });

  test("The loader doesn't process SVG and GIF (absolute url)", () => {
    const src = 'https://example.com/image.svg';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(src);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test('The loader adds the base URL to relative SVG and GIF only', () => {
    addEnvVar('NODE_ENV', 'production');
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL', 'https://app.example.com');

    const remote = 'https://example.com/image.svg';

    expect(uploadcareLoader({ src: remote, width: 500 })).toBe(remote);
    expect(uploadcareLoader({ src: '/image.svg', width: 500 })).toBe(
      'https://app.example.com/image.svg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL');
    removeEnvVar('NODE_ENV');
  });

  test("The loader doesn't process SVG and GIF (relative url)", () => {
    const src = '/image.svg';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(src);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test('The loader returns SVG and GIF hosted on the CDN as is', () => {
    const src =
      'https://ucarecdn.com/375bba4b-35db-4cb8-8fc7-7540625f2181/next.svg';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(src);

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test("The loader doesn't process statically imported SVG and GIF", () => {
    addEnvVar('NODE_ENV', 'production');
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL', 'https://app.example.com');

    // Next.js adds a hash to the names of these files.
    const src = '/_next/static/media/logo.1be6ab96.svg';

    expect(uploadcareLoader({ src, width: 500 })).toBe(
      'https://app.example.com/_next/static/media/logo.1be6ab96.svg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL');
    removeEnvVar('NODE_ENV');
  });

  test("The loader doesn't process SVG and GIF with a query in the URL", () => {
    // The token of a signed URL has slashes in it.
    const src =
      'https://1s4oyld5dc.s.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/logo.svg?token=exp=1798675200~acl=/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/*~hmac=0a1b2c';

    expect(uploadcareLoader({ src, width: 500 })).toBe(src);
  });

  test('The loader processes images hosted on the default CDN domain properly', () => {
    const src =
      'https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/vercel.png';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      `https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/vercel.png`
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test('The loader processes images hosted on a custom CDN domain properly', () => {
    const src =
      'https://cdn.example.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/image.png';

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_CUSTOM_CDN_DOMAIN', 'cdn.example.com');

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      `https://cdn.example.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/image.png`
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_CUSTOM_CDN_DOMAIN');
  });

  test('The loader processes images hosted on a project subdomain properly', () => {
    const src =
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/vercel.png';

    const result = uploadcareLoader({
      src,
      width: 500,
      quality: 80
    });

    expect(result).toBe(
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/vercel.png'
    );
  });

  test('The loader accepts a CDN URL without a trailing slash', () => {
    const src =
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb';

    expect(uploadcareLoader({ src, width: 500 })).toBe(
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/smart/'
    );
  });

  test('The loader keeps the operations that a CDN URL already has', () => {
    const src =
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/crop/300x300/center/vercel.png';

    expect(uploadcareLoader({ src, width: 500 })).toBe(
      'https://1s4oyld5dc.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/crop/300x300/center/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/smart/vercel.png'
    );
  });

  test('The loader keeps the token of a signed URL intact', () => {
    const file =
      'https://1s4oyld5dc.s.ucarecd.net/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/';
    const operations =
      '-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/';
    const token =
      '?token=exp=1798675200~acl=/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/*~hmac=0a1b2c';

    expect(
      uploadcareLoader({ src: `${file}${token}`, width: 500, quality: 80 })
    ).toBe(`${file}${operations}${token}`);

    expect(
      uploadcareLoader({
        src: `${file}vercel.png${token}`,
        width: 500,
        quality: 80
      })
    ).toBe(`${file}${operations}vercel.png${token}`);
  });

  test('The loader uses the custom proxy domain', () => {
    const src = 'https://example.com/image.jpg';
    const path =
      '/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/normal/https://example.com/image.jpg';

    // A full domain is used as is.

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN',
      'proxy.example.com'
    );

    expect(uploadcareLoader({ src, width: 500, quality: 80 })).toBe(
      `https://proxy.example.com${path}`
    );

    // A bare name is a subdomain of ucr.io.

    addEnvVar('NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN', 'my-proxy');

    expect(uploadcareLoader({ src, width: 500, quality: 80 })).toBe(
      `https://my-proxy.ucr.io${path}`
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN');
  });

  test('The loader sets max resolution for different formats properly', () => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    // Not a jpg image. Should be max 3000 width.

    let src = 'https://example.com/image.png';

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS',
      'format/auto'
    );

    let result = uploadcareLoader({
      src,
      width: 9999,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/3000x/-/quality/normal/https://example.com/image.png'
    );

    // Jpg image by format. Should be max 5000 width.

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS',
      'format/jpeg'
    );

    result = uploadcareLoader({
      src,
      width: 9999,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/jpeg/-/stretch/off/-/progressive/yes/-/resize/5000x/-/quality/normal/https://example.com/image.png'
    );

    // // Jpg image by extension with auto format.
    // // Should be max 5000 width with /format/jpeg/ forced.

    src = 'https://example.com/image.jpg';

    addEnvVar(
      'NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS',
      'format/auto'
    );

    result = uploadcareLoader({
      src,
      width: 9999,
      quality: 80
    });

    expect(result).toBe(
      'https://test-public-key.ucr.io/-/format/jpeg/-/stretch/off/-/progressive/yes/-/resize/5000x/-/quality/normal/https://example.com/image.jpg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS');
  });

  test('The loader recognizes a JPEG with several dots in its name', () => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const src = 'https://example.com/my.photo.jpg';

    expect(uploadcareLoader({ src, width: 9999 })).toBe(
      'https://test-public-key.ucr.io/-/format/jpeg/-/stretch/off/-/progressive/yes/-/resize/5000x/-/quality/smart/https://example.com/my.photo.jpg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  test("The loader doesn't take a name without dots for an extension", () => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    const src = 'https://example.com/avatar/svg';

    expect(uploadcareLoader({ src, width: 500 })).toBe(
      'https://test-public-key.ucr.io/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/500x/-/quality/smart/https://example.com/avatar/svg'
    );

    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });
});
