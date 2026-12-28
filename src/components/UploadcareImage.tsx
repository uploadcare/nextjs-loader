'use client';

import NextImage, { ImageProps } from 'next/image.js';
import React, { ReactElement } from 'react';
import { uploadcareLoader } from '../utils/loader.js';

export function UploadcareImage(props: ImageProps): ReactElement {
  // Node.js puts the component in `default`, because next/image is CommonJS. Bundlers may unwrap it.
  const Image = NextImage.default ?? NextImage;
  return <Image loader={uploadcareLoader} {...props} />;
}
