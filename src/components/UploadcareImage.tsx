'use client';

import NextImage, { ImageProps } from 'next/image.js';
import React, { ReactElement } from 'react';
import { uploadcareLoader } from '../utils/loader.js';

export function UploadcareImage({
  quality,
  ...props
}: ImageProps): ReactElement {
  // Node.js puts the component in `default`, because next/image is CommonJS. Bundlers may unwrap it.
  const Image = NextImage.default ?? NextImage;

  if (props.loader) {
    return <Image {...props} quality={quality} />;
  }

  // Next.js 16 warns about a `quality` that isn't in `images.qualities`, so only our loader gets it.
  return (
    <Image
      {...props}
      loader={(loaderProps) =>
        uploadcareLoader({
          ...loaderProps,
          quality: quality ? Number(quality) : undefined
        })
      }
    />
  );
}
