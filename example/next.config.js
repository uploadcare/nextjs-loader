const path = require('path');

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  turbopack: {
    // The demo uses the package from the parent directory.
    root: path.join(__dirname, '..'),
  },
  images: {
    loader: 'custom',
    loaderFile: "./node_modules/@uploadcare/nextjs-loader/build/loader.js",
  },
}
