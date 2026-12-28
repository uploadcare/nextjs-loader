/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadcareImage } from '../components/UploadcareImage.js';
import { addEnvVar, removeEnvVar } from './utils/index.js';

describe('UploadcareImage', () => {
  beforeEach(() => {
    addEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY', 'test-public-key');

    cleanup();
  });

  afterEach(() => {
    removeEnvVar('NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY');
  });

  it('should render passed image with default settings properly', () => {
    const src =
      'https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/vercel.png';

    render(
      <UploadcareImage
        src={src}
        width={500}
        height={500}
        quality={75}
        alt="Test image"
        // Necessary because lazy-loading causes a placeholder image render first.
        loading="eager"
      />
    );

    expect(screen.getByRole('img').getAttribute('src')).toEqual(
      'https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/1080x/-/quality/normal/vercel.png'
    );
  });

  it('should accept src without filename', () => {
    const src = 'https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/';

    render(
      <UploadcareImage
        alt="Test image"
        src={src}
        width={500}
        height={500}
        quality={75}
        // Necessary because lazy-loading causes a placeholder image render first.
        loading="eager"
      />
    );

    expect(screen.getByRole('img').getAttribute('src')).toEqual(
      'https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/-/format/auto/-/stretch/off/-/progressive/yes/-/resize/1080x/-/quality/normal/'
    );
  });

  it('should apply quality without the Next.js warning about images.qualities', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    render(
      <UploadcareImage
        alt="Test image"
        src="https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/"
        width={500}
        height={500}
        quality="90"
        loading="eager"
      />
    );
    const warnings = warn.mock.calls.flat().join();
    warn.mockRestore();

    expect(screen.getByRole('img').getAttribute('src')).toContain(
      '/-/quality/best/'
    );
    expect(warnings).not.toContain('images.qualities');
  });

  it('should use smart quality by default', () => {
    render(
      <UploadcareImage
        alt="Test image"
        src="https://ucarecdn.com/a6f8abc8-f92e-460a-b7a1-c5cd70a18cdb/"
        width={500}
        height={500}
        loading="eager"
      />
    );

    expect(screen.getByRole('img').getAttribute('src')).toContain(
      '/-/quality/smart/'
    );
  });

  it('should pass quality to a custom loader', () => {
    render(
      <UploadcareImage
        alt="Test image"
        src="/image.jpg"
        width={500}
        height={500}
        quality={75}
        loader={({ src, width, quality }) => `${src}?w=${width}&q=${quality}`}
        loading="eager"
      />
    );

    expect(screen.getByRole('img').getAttribute('src')).toEqual(
      '/image.jpg?w=1080&q=75'
    );
  });
});
