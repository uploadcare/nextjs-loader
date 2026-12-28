// The build bundles this file. If the package were a regular dependency, webpack would load it
// asynchronously in the Pages Router, and next/image can't use such a `loaderFile`.
export {
  joinModifiers,
  normalizeModifiers,
  tinyBuild,
  tinyParse
} from '@uploadcare/cdn-url';
