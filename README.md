# Voxel Christmas tree

A fullscreen voxel Christmas tree page: drag to turn it, tap it to hang a light, tap the light again to take it down. A "Take lights down" button appears once any are hung. Built with three.js, bundled by esbuild, and served by nginx in a container image.

## Develop

```sh
npm install
npm run build        # writes dist/
npm run dev          # build, then serve dist/ on http://localhost:8080
```

`src/main.js` holds the scene; `src/index.html` holds the page and its styles.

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
