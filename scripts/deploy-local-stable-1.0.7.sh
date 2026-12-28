#!/usr/bin/env bash
# Deploy an exact audited production manifest to the existing SPDpage compose service.
# No other services or volumes are removed. Run on the Docker host with sudo access.
set -Eeuo pipefail
umask 077
SHA=${1:-}
DIGEST=${2:-}
[[ "$SHA" =~ ^[0-9a-f]{40}$ && "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "Usage: $0 <verified-sha> <verified-manifest-digest>" >&2; exit 2; }
VERSION=1.0.7
REGISTRY=ghcr.io/spdpcbuild-dev/spdpage
CONTAINER=spdpage
sudo -v
PROJECT=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$CONTAINER")
SERVICE=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$CONTAINER")
STACK=$(sudo docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$CONTAINER")
test "$PROJECT" = spdpage
test "$SERVICE" = spdpage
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
IMAGE=$(python3 - "$WORK/compose.json" "$WORK/running.json" "$DIGEST" <<'PY'
import json
import sys
service = json.load(open(sys.argv[1]))["services"]["spdpage"]
running = json.load(open(sys.argv[2]))[0]
image = service.get("image")
if image not in ("ghcr.io/spdpcbuild-dev/spdpage:1.0.7", "ghcr.io/spdpcbuild-dev/spdpage:latest", "ghcr.io/spdpcbuild-dev/spdpage@" + sys.argv[3]) or service.get("container_name") != "spdpage":
    raise SystemExit("Image/container mismatch; deployment stopped")
expected = {(v["type"], v["source"], v["target"], not v.get("read_only", False)) for v in service.get("volumes", [])}
actual = {(v["Type"], v["Source"], v["Destination"], v["RW"]) for v in running["Mounts"]}
if expected != actual:
    raise SystemExit("Mount mismatch; deployment stopped")
env = dict(v.split("=", 1) for v in running["Config"]["Env"] if "=" in v)
for key, value in service.get("environment", {}).items():
    if value is None or env.get(key) != str(value):
        raise SystemExit("Environment mismatch; deployment stopped")
ports = sorted((str(p["target"]) + "/" + p.get("protocol", "tcp"), str(p["published"]), p.get("host_ip", "") or "") for p in service.get("ports", []))
actual_ports = sorted((k, str(v["HostPort"]), v.get("HostIp", "") or "") for k, entries in (running["HostConfig"]["PortBindings"] or {}).items() for v in entries)
if ports != actual_ports:
    raise SystemExit("Port binding mismatch; deployment stopped")
print(image)
PY
)
echo "Existing container configuration verified."
OLD_IMAGE=$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")
ROLLBACK="spdpage:rollback-$(date +%Y%m%d-%H%M%S)"
sudo docker tag "$OLD_IMAGE" "$ROLLBACK"
sudo docker pull "$REGISTRY@$DIGEST"
NEW_IMAGE=$(sudo docker image inspect -f '{{.Id}}' "$REGISTRY@$DIGEST")
test "$(sudo docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$NEW_IMAGE")" = "$SHA"
test "$(sudo docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$NEW_IMAGE")" = "$VERSION"
# Bind the user's declared tag locally to the exact verified manifest. A digest
# reference is already immutable and needs no tag alias.
if [[ "$IMAGE" != *@* ]]; then sudo docker tag "$NEW_IMAGE" "$IMAGE"; fi
# Capture a local rollback copy before recreate. This private path is not tracked or uploaded.
BACKUP_ROOT="$HOME/.spdpage-deploy-backups"
mkdir -p "$BACKUP_ROOT"
chmod 700 "$BACKUP_ROOT"
BACKUP=$(mktemp -d "$BACKUP_ROOT/config.XXXXXXXX")
chmod 700 "$BACKUP"
if ! sudo docker cp "$CONTAINER:/app/config/." "$BACKUP/"; then
  echo "Config backup failed; live container unchanged." >&2
  exit 1
fi
# If another deployment modified the stack while building, fail closed.
"${DC[@]}" config --format json > "$WORK/compose-recheck.json"
if ! cmp -s "$WORK/compose.json" "$WORK/compose-recheck.json" || \
   [[ "$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")" != "$OLD_IMAGE" ]]; then
  echo "Configuration changed during build; deployment stopped." >&2
  exit 1
fi
RECREATE=("${DC[@]}" up -d --no-deps --force-recreate --no-build --pull never --wait --wait-timeout 120 "$SERVICE")
if "${RECREATE[@]}" && [[ "$(sudo docker inspect -f '{{.Image}}' "$CONTAINER")" == "$NEW_IMAGE" ]]; then
  sudo docker ps --filter "name=^/${CONTAINER}$"
  printf 'DEPLOYED: %s (%s)\nRollback image: %s\nLocal config backup: %s\n' "$VERSION" "$SHA" "$ROLLBACK" "$BACKUP"
else
  echo "Startup failed; stopping replacement. Restore the configuration backup and previous image only after review." >&2
  sudo docker stop "$CONTAINER" || true
  printf 'Rollback image: %s\nConfig backup: %s\n' "$ROLLBACK" "$BACKUP"
  exit 1
fi
