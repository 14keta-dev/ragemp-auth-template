#!/bin/sh
set -eu

cd /srv/ragemp

[ -f conf.json ] || echo '{}' > conf.json

edit() {
  tmp="$(mktemp)"
  jq "$@" conf.json > "$tmp"
  cat "$tmp" > conf.json
  rm -f "$tmp"
}

edit --arg v "${RAGEMP_BIND:-0.0.0.0}" '.bind = $v'

if [ -n "${RAGEMP_PORT:-}" ]; then
  edit --argjson v "$RAGEMP_PORT" '.port = $v'
fi
if [ -n "${RAGEMP_NAME:-}" ]; then
  edit --arg v "$RAGEMP_NAME" '.name = $v'
fi
if [ -n "${RAGEMP_MAX_PLAYERS:-}" ]; then
  edit --argjson v "$RAGEMP_MAX_PLAYERS" '.maxplayers = $v'
fi

exec ./ragemp-server