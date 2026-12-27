'use client';

import Image, { ImageProps } from 'next/image';
import React, { ReactElement } from 'react';
import { uploadcareLoader } from '../utils/loader';

export function UploadcareImage(props: ImageProps): ReactElement {
  return <Image loader={uploadcareLoader} {...props} />;
}
