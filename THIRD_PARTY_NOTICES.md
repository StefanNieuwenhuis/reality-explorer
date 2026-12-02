# Third-party notices

The MIT License in `LICENSE` covers the original content of this repository.
It does not relicense third-party material, which keeps its own terms.

## Bundled in this repository

- `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`:
  default assets from `create-next-app` (Next.js, Vercel, Inc., MIT License;
  `next` and Vercel names and logos are trademarks of their owners).
  Currently unreferenced by the application.

## Dependencies (not redistributed here)

npm packages are installed from the public registry at build time and are not
copied into this repository. Each keeps its own license, recorded in
`package-lock.json` and in the package's own files after `npm ci`. At the
time of writing the locked tree uses permissive and weak-copyleft licenses
(MIT, Apache-2.0, ISC, BSD, MPL-2.0, LGPL-3.0-or-later, BlueOak-1.0.0,
CC-BY-4.0, CC0-1.0, 0BSD, Python-2.0). The LGPL-3.0 packages are optional
platform binaries for `sharp` (libvips) used unmodified. Anyone who
redistributes a built bundle or container must include the notices of the
packages it contains.

## Fonts

Geist and Geist Mono are loaded at build time through `next/font/google`
(SIL Open Font License 1.1, Vercel). Font files are not stored in this
repository.
