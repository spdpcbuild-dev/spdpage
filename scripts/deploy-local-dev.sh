#!/usr/bin/env bash
# Deploy an exact reviewed dev commit to the already-existing SPDpage compose service.
# No other services or volumes are removed. Run on the Docker host with sudo access.
set -Eeuo pipefail
umask 077
SHA=${1:-}
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "Usage: $0 <verified-commit-sha>" >&2; exit 2; }
VERSION=1.0.7-dev
IMAGE=spdpage:dev
CONTAINER=spdpage
sudo -v
PROJECT=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$CONTAINER")
SERVICE=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$CONTAINER")
STACK=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$CONTAINER")
test "$PROJECT" = spdpage
test "$SERVICE" = spdpage
test "$(sudo docker inspect -f '{{.Config.Image}}' "$CONTAINER")" = "$IMAGE"
[[ -n "$STACK" && "$STACK" != *,* ]] || { echo "Multiple/unknown compose files; stop to preserve configuration." >&2; exit 1; }
if [[ "$STACK" == /data/* ]]; then
  PORTAINER_DATA=$(sudo docker inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Source}}{{end}}{{end}}' portainer)
  test -n "$PORTAINER_DATA"
  STACK="$PORTAINER_DATA${STACK#/data}"
fi
sudo test -f "$STACK"
STACK_DIR=$(dirname "$STACK")
DC=(sudo docker compose -p "$PROJECT" --project-directory "$STACK_DIR" -f "$STACK")
if sudo test -f "$STACK_DIR/stack.env"; then
  DC+=(--env-file "$STACK_DIR/stack.env")
fi
WORK=$(mktemp -d)
trap 'rm -rf -- "$WORK"' EXIT
"${DC[@]}" config --format json > "$WORK/compose.json"
sudo docker inspect "$CONTAINER" > "$WORK/running.json"
python3 - "$WORK/compose.json" "$WORK/running.json" <<'PY'
import json
import sys
service = json.load(open(sys.argv[1]))["services"]["spdpage"]
running = json.load(open(sys.argv[2]))[0]
if service.get("image") != "spdpage:dev" or service.get("container_name") != "spdpage":
    raise SystemExit("Image/container mismatch; deployment stopped")
expected = {(v["type"], v["source"], v["target"], not v.get("read_only", False)) for v in service.get("volumes", [])}
actual = {(v["Type"], v["Source"], v["Destination"], v["RW"]) for v in running["Mounts"]}
if expected != actual:
    raise SystemExit("Mount mismatch; deployment stopped")
env = dict(v.split("=", 1) for v in running["Config"]["Env"] if "=" in v)
for key, value in service.get("environment", {}).items():
    if value is None or env.get(key) != str(value):
        raise SystemExit("Environment mismatch; deployment stopped")
print("Existing container configuration verified.")
PY
OLD_IMAGE=$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")
ROLLBACK="spdpage:rollback-$(date +%Y%m%d-%H%M%S)"
sudo docker tag "$OLD_IMAGE" "$ROLLBACK"
git init -q "$WORK/src"
git -C "$WORK/src" fetch --depth=1 https://github.com/spdpcbuild-dev/spdpage.git "$SHA"
git -C "$WORK/src" checkout --detach FETCH_HEAD
test "$(git -C "$WORK/src" rev-parse HEAD)" = "$SHA"
test "$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$WORK/src/package.json")" = "$VERSION"
# Build before touching the running container or its config.
sudo docker build --build-arg VERSION="$VERSION" --build-arg REVISION="$SHA" \
  --build-arg BUILDTIME="$(date -u +%FT%TZ)" \
  --label "org.opencontainers.image.revision=$SHA" --label "org.opencontainers.image.version=$VERSION" \
  -t "$IMAGE" "$WORK/src"
NEW_IMAGE=$(sudo docker image inspect -f '{{.Id}}' "$IMAGE")
test "$(sudo docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMAGE")" = "$SHA"
# Capture a local rollback copy before recreate. This private path is not tracked or uploaded.
BACKUP_ROOT="$HOME/.spdpage-deploy-backups"
mkdir -p "$BACKUP_ROOT"
chmod 700 "$BACKUP_ROOT"
BACKUP=$(mktemp -d "$BACKUP_ROOT/config.XXXXXXXX")
chmod 700 "$BACKUP"
if ! sudo docker cp "$CONTAINER:/app/config/." "$BACKUP/"; then
  echo "Config backup failed; live container unchanged." >&2
  sudo docker tag "$ROLLBACK" "$IMAGE"
  exit 1
fi
# If another deployment modified the stack while building, fail closed.
"${DC[@]}" config --format json > "$WORK/compose-recheck.json"
if ! cmp -s "$WORK/compose.json" "$WORK/compose-recheck.json" || \
   [[ "$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")" != "$OLD_IMAGE" ]]; then
  echo "Configuration changed during build; deployment stopped." >&2
  # Do not overwrite another deployment's tag if it no longer points at our image.
  if [[ "$(sudo docker image inspect -f '{{.Id}}' "$IMAGE")" == "$NEW_IMAGE" ]]; then
    sudo docker tag "$ROLLBACK" "$IMAGE"
  fi
  exit 1
fi
RECREATE=("${DC[@]}" up -d --no-deps --force-recreate --no-build --pull never --wait --wait-timeout 120 "$SERVICE")
if "${RECREATE[@]}" && [[ "$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")" == "$NEW_IMAGE" ]]; then
  sudo docker ps --filter "name=^/${CONTAINER}$"
  printf 'DEPLOYED: %s (%s)\nRollback image: %s\nLocal config backup: %s\n' "$VERSION" "$SHA" "$ROLLBACK" "$BACKUP"
else
  echo "Startup failed; restoring previous image, retaining configuration and local backup." >&2
  sudo docker tag "$ROLLBACK" "$IMAGE"
  "${RECREATE[@]}"
  printf 'Rollback image: %s\nConfig backup: %s\n' "$ROLLBACK" "$BACKUP"
  exit 1
fi
