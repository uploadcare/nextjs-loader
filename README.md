# Uploadcare custom image loader for Next.js
![Test Status][test-status-img]
[![NPM version][npm-img]][npm-link]

<a href="https://uploadcare.com/?utm_source=github&utm_campaign=nextjs-loader">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://ucarecdn.com/0c643d09-f5cb-47f5-ac55-8e5273819476/uploadcare-logo-mark-inverted.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://ucarecdn.com/4f546650-8772-4222-baf3-2ad2d5a855b0/uploadcare-logo-mark.svg">
    <img align="right" width="56" height="56"
      src="https://ucarecdn.com/4f546650-8772-4222-baf3-2ad2d5a855b0/uploadcare-logo-mark.svg"
      alt="">
  </picture>
</a>

The package helps you use the Uploadcare's transformation and CDN services from a Next.js app smoothly and easily.

It provides the `uploadcareLoader` function, which you can use as [a custom loader for the Next's Image component](https://nextjs.org/docs/api-reference/next/image#loader), and the `UploadcareImage` component with the custom loader enabled by default.

* [Demo](#demo)
* [Dependencies](#dependencies)
* [Installation](#installation)
* [Configuration](#configuration)
* [Usage](#usage)
* [Props](#props)
* [Notes](#notes)
* [Known Issues](#known-issues)
* [Links](#links)

## Demo

Look at the demo [here][demo-link].

## Dependencies

The only dependency is Next.js >= 11.1.0.

## Installation

```shell_script
npm install @uploadcare/nextjs-loader
```

## Configuration

Inform Next that you're going to use a custom image loader through `next.config.js`:

```js
// next.config.js
module.exports = {
  images: {
    loader: "custom"
  }
}
```

Add your public Uploadcare key to your `.env*` config file. You can copy it from Dashboard -> API Keys -> Public key.

```ini
#.env
NEXT_PUBLIC_UPLOADCARE_PUBLIC_KEY="YOUR_PUBLIC_KEY"
```

Alternatively, in case you're using a [custom proxy endpoint][docs-custom-proxy-endpoint], set the proxy domain.

```ini
#.env
NEXT_PUBLIC_UPLOADCARE_CUSTOM_PROXY_DOMAIN="proxy.example.com"
```

If you're using a proxy, provide your application's base URL (also whitelisted), which is required to process local images properly:

```ini
#.env
NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL="https://your-domain.com/"
```

If you deploy to Vercel, see [Vercel previews](#vercel-previews) first.

That's it. You may now use `@uploadcare/nextjs-loader` in your app (see [Usage](#usage)).

---

Below are optional parameters which you may not need:

```ini
#.env
# A comma-separated list of transformation parameters. Default: format/auto, stretch/off, progressive/yes
NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS="format/auto, stretch/off, progressive/yes"
# Your custom CDN domain, if you have one. Default: ucarecdn.com
NEXT_PUBLIC_UPLOADCARE_CUSTOM_CDN_DOMAIN="cdn.example.com"
```

> Please note `NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS` override corresponding default parameters and keep others in place.

Image transformation settings example:

```js{noAutoLinker}
# .env
NEXT_PUBLIC_UPLOADCARE_TRANSFORMATION_PARAMETERS="format/auto, quality/smart_retina, stretch/off, progressive/yes"
```

The default image transformation parameters are `format/auto, stretch/off, progressive/yes`. 
If `quality` isn't explicitly specified, the plugin will use `quality/smart` by default.

Images on your [project's subdomain][docs-cdn-domains], such as `https://1s4oyld5dc.ucarecd.net/:uuid/`, need no configuration. The loader recognizes every `*.ucarecd.net` domain and gets such images directly from the CDN, without the proxy.

### Vercel previews

Every Vercel preview has its own domain, and the proxy only downloads images from domains you allowed. So set `NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL` in your [Vercel project settings][vercel-env], for the Production environment only, instead of in `.env`. Previews then serve local images as they are, without optimization. Other images work as usual.

To optimize local images in previews too:

1. Ask [Uploadcare support](mailto:help@uploadcare.com) to allow the domains of your previews for the proxy, because the dashboard doesn't accept wildcards like `*.vercel.app`. Keep in mind that this wildcard lets any site on Vercel use your proxy.
2. Turn off [Deployment Protection][vercel-protection] for previews. New projects have it on, and the proxy can't get past it.
3. Add the domain of the preview to `.env`. In production, the value from the project settings has priority.

   ```ini
   # .env
   NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL="https://$VERCEL_URL"
   ```

   Don't use `env` in `next.config.js` for this. In the Pages Router, `UploadcareImage` doesn't get that value on the server. If you run production builds on your computer, set the base URL in `.env.local`, because `VERCEL_URL` is empty there.

The proxy saves images to your Uploadcare project, so every preview adds its own copies.

## Usage

**Option 1**. Use the `UploadcareImage` component and leave us the rest ;)
```tsx
import UploadcareImage from '@uploadcare/nextjs-loader';

<UploadcareImage
  alt="A test image"
  src="https://your-domain/image.jpg"
  width="400"
  height="300"
/>
```
The `UploadcareImage` component supports the same parameters as the Next `Image` component. It works in both Server and Client Components.

**Option 2**. Pass `uploadcareLoader` to the `Image` component:

```tsx
import Image from 'next/image';
import { uploadcareLoader } from '@uploadcare/nextjs-loader';

<Image
  alt="A test image"
  src="https://your-domain/image.jpg"
  width="400"
  height="300"
  quality="80"
  loader={uploadcareLoader}
/>
```

If you use the App Router, do this in a Client Component (`'use client'`), because Next.js can't pass functions like `loader` from Server Components. In Server Components, use Option 1 or Option 3.

**Option 3 (Next.js v13+ only)**. Use the [`loaderFile` setting][loader-file] to enable Uploadcare image loader for all images by default.

1. Configure the `loaderFile` in your `next.config.js` like the following:

```js
module.exports = {
  images: {
    loader: 'custom',
    loaderFile: './node_modules/@uploadcare/nextjs-loader/build/loader.js',
  },
}
```

2. Use `Image` as usual, with Uploadcare loader enabled implicitly:

```tsx
import Image from 'next/image';

<Image
  alt="A test image"
  src="https://your-domain/image.jpg"
  width="400"
  height="300"
  quality="80"
/>
```

Next.js 13.0–13.4.7 can't use this file directly, because it's an ES module. Create your own loader file there and set `loaderFile` to it. This also works in later versions, for example if you want to change the loader's parameters. Import the loader by its path. If you import it from `@uploadcare/nextjs-loader`, the build can fail.

```js
// image-loader.js, next to next.config.js
import uploadcareLoader from './node_modules/@uploadcare/nextjs-loader/build/loader.js';

export default function imageLoader(props) {
  return uploadcareLoader(props);
}
```

**Option 4**. Use the [next-image-loader](https://www.npmjs.com/package/next-image-loader) plugin to enable Uploadcare image loader for all images by default

In that case, you may not need the `loader: "custom"` setting in your `next.config.js`.

The plugin doesn't build with Next.js 13.4.8 and later. Use Option 3 there.

1. Install [next-image-loader](https://www.npmjs.com/package/next-image-loader) and enable it as described in its README.

2. Create `image-loader.config.js` in the project root (in the same directory as `next.config.js`)
and add this code to it:

```js
// image-loader.config.js
import { imageLoader } from 'next-image-loader/build/image-loader';
import uploadcareLoader from './node_modules/@uploadcare/nextjs-loader/build/loader.js';

imageLoader.loader = uploadcareLoader;
```

3. Use `Image` as usual, with Uploadcare loader enabled implicitly:

```tsx
import Image from 'next/image';

<Image
  alt="A test image"
  src="https://your-domain/image.jpg"
  width="400"
  height="300"
  quality="80"
/>
```

Please note that you can still use any other loader for a separate image like this:

```tsx
import Image from 'next/image';
import anotherLoader from '[another-loader-project-name]';

<Image
  alt="A test image"
  src="https://your-domain/image.jpg"
  width="400"
  height="300"
  quality="80"
  loader={anotherLoader}
/>
```

where `anotherLoader` will be used instead of the Uploadcare loader for this particular image.

## Props

### `placeholder` and `blurDataURL`

[Read Next.js Image Component docs](https://nextjs.org/docs/api-reference/next/image#placeholder) about `placeholder` and `blurDataURL`.

There are two possible use cases:

  1. [When `src` is a string](#when-src-is-a-string)
  2. [When `src` is a static import](#when-src-is-a-static-import)

#### When `src` is a string

If you pass `placeholder="blur"` to the `Image` or `UploadcareImage` component, the `blurDataURL` property will be used as the placeholder. In this case you must provide the `blurDataURL` property using our `getBlurDataURL` server-side helper.

Here is the `getBlurDataURL` interface:

```ts
function getBlurDataURL(
  src: string,
  width = 10,
  quality = 1
): Promise<string>
```

The promise rejects if the image can't be loaded, so a missing image fails the build. Catch the error if you'd rather render the page without the placeholder.

Usage example:

```tsx
import UploadcareImage, { getBlurDataURL } from '@uploadcare/nextjs-loader';

const BLUR_IMAGE_URL = "https://your-domain/image.jpg"

export const getStaticProps = async () => {
  const blurDataURL = await getBlurDataURL(BLUR_IMAGE_URL);

  return {
    props: { blurDataURL }
  };
};

export default ({ blurDataURL }) => {
  return (
    <UploadcareImage
      alt="Blurred image"
      src={BLUR_IMAGE_URL}
      width="400"
      height="300"
      placeholder="blur"
      blurDataURL={blurDataURL}
    />
  )
}
```

#### When `src` is a static import

You can use both `UploadcareImage` and `Image` component with custom loader. In this case Next.js will generate base64 encoded image for `blurDataURL` automatically during build time.

```tsx
import staticImage from 'image.jpg'

<UploadcareImage
  alt="A test image"
  src={staticImage}
  width="400"
  height="300"
  quality="80"
  placeholder="blur"
/>
```

## Notes

- If you have jpegs larger than 3000px and you want loader to resize them up to 5000px, you need to pass filename with `jpeg` or `jpg`  extension to the src url. See [Output image dimensions docs](https://uploadcare.com/docs/transformations/image/#dimensions) for more details. When no filename provided, we'll treat the image as non-jpeg and can resize it up to 3000px only.

- If you pass a local image url, the loader returns it AS IS if the app is run in the development mode or if the `NEXT_PUBLIC_UPLOADCARE_APP_BASE_URL` is not set.

- Next.js Image component allows numeric only `quality` value. Uploadcare CDN supports string-based quality only (see [our docs](https://uploadcare.com/docs/transformations/image/compression/#operation-quality)). So numeric quality values will be mapped onto string ones using the following intervals:

  - 1-38 - lightest
  - 39-70 - lighter
  - 71-80 - normal
  - 81-88 - better
  - 89-100 - best

- In development mode, Next.js 16 warns about `quality` values that aren't listed in `images.qualities` (`[75]` by default). The loader applies them anyway. To remove the warning, list the values you use in your `next.config.js`, e.g. `images: { qualities: [75, 80] }`.

- This package is an ES module, which Jest can't load from `node_modules` by default. If your tests use `next/jest`, add the package to your `next.config.js`: `transpilePackages: ['@uploadcare/nextjs-loader']`. In other Jest setups, change `transformIgnorePatterns` so that Jest transforms the package. Vitest works as is.

- If you use [signed URLs][docs-signed-urls], the token's ACL has to cover transformed images, e.g. `/:uuid/*`. The loader adds image operations to the path, so the CDN rejects tokens issued for the original file only.

## Known Issues

**Issue 1:** Console warning like this:
> Image with src "${src}" has a "loader" property that does not implement width. Please implement it or use the "unoptimized" property instead.
Read more: https://nextjs.org/docs/messages/next-image-missing-loader-width

Next checks whether the image url which loader generates has the exact value which user passed through the `width` property of the `Image` component. And because the Uploadcare loader doesn't process SVG and GIF images, it just returns the same `src` value without adding any transformation parameters to it (including `width`). That's why Next reports the console warning.

**Fix:** Ignore the warning for now.

## Links

- [Uploadcare image compression documentation][uploadcare-transformation-image-compression-docs]
- [Uploadcare File Uploader for React](https://github.com/uploadcare/react-widget)

[test-status-img]: https://github.com/uploadcare/nextjs-loader/actions/workflows/test-and-lint.yml/badge.svg
[npm-img]: https://img.shields.io/npm/v/@uploadcare/nextjs-loader.svg
[npm-link]: https://www.npmjs.com/package/@uploadcare/nextjs-loader
[demo-link]: https://uploadcare-nextjs-loader.netlify.app/
[uploadcare-transformation-image-compression-docs]: https://uploadcare.com/docs/transformations/image/compression/?utm_source=github&utm_campaign=nextjs-loader
[docs-custom-proxy-endpoint]: https://uploadcare.com/docs/delivery/proxy/#usage-endpoint
[docs-cdn-domains]: https://uploadcare.com/docs/delivery/cdn/
[docs-signed-urls]: https://uploadcare.com/docs/security/secure-delivery/
[vercel-env]: https://vercel.com/docs/environment-variables
[vercel-protection]: https://vercel.com/docs/deployment-protection
[last-next-12-release]: https://github.com/uploadcare/nextjs-loader/tree/v0.4.0
[loader-file]: https://nextjs.org/docs/api-reference/next/image#loader-configuration
