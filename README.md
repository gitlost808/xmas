# Voxel Christmas tree

A fullscreen voxel Christmas tree page: drag to turn it, tap it to hang a light, tap the light again to take it down. A "Take lights down" button appears once any are hung. Built with three.js, bundled by esbuild, and served by nginx in a container image.

## New Year

From 26 December a pixel countdown to midnight, in the visitor's own time zone, stands above the tree. In the last ten seconds the lights fill the tree from the bottom up, and on 1 January it shows "HAPPY <year>" with fireworks. The rest of the year the page is the plain tree. With reduced motion there are no fireworks and the lights stay on.

Add `?now=2026-12-31T23:59:45` to the address to rehearse midnight.

## Develop

```sh
npm install
npm run build        # writes dist/
npm test             # checks the countdown's dates and texts
npm run dev          # build, then serve dist/ on http://localhost:8080
```

`src/main.js` holds the scene; `src/newyear.js` holds the countdown's dates and pixel font; `src/index.html` holds the page and its styles.

## Image

GitHub Actions (`.github/workflows/image.yml`) builds `linux/amd64` and `linux/arm64` images and pushes them to `ghcr.io/<owner>/<repo>`:

| Trigger | Tags |
|---|---|
| push to `main` | `latest`, `sha-<short>` |
| tag `v1.2.3` | `1.2.3`, `1.2`, `sha-<short>` |
| pull request | built only, not pushed |

Run it:

```sh
docker run -p 8080:8080 ghcr.io/<owner>/<repo>:latest
```

The container listens on port 8080 as a non-root user, with a health check at `/healthz`.

Local build without buildx: `docker build --build-arg BUILDPLATFORM=linux/amd64 -t xmas-tree .`

## Explore

`explore/` holds the four early prototypes (light spiral, low-poly, voxel, CSS). They're not part of the image.
