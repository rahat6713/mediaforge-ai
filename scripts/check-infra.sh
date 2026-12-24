#!/usr/bin/env bash
# Read-only checks against the running Compose project.
set -euo pipefail

corepack pnpm infra exec -T postgres sh -ec '
  export PGPASSWORD="$(cat "$POSTGRES_PASSWORD_FILE")"
  result=$(psql -XwAt -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT 1")
  test "$result" = 1
  echo "PostgreSQL authenticated TCP query passed"
'

corepack pnpm infra exec -T redis sh -ec '
  unset REDISCLI_AUTH
  case "$(redis-cli ping)" in
    NOAUTH*) ;;
    *) echo "Expected Redis to require authentication" >&2; exit 1 ;;
  esac
  export REDISCLI_AUTH="$(cat /run/secrets/redis_password)"
  test "$(redis-cli -e ping)" = PONG
  check_setting() {
    actual=$(redis-cli -e --raw config get "$1")
    test "$actual" = "$(printf "%s\n%s" "$1" "$2")" ||
      { echo "Unexpected Redis setting $1" >&2; exit 1; }
  }
  check_setting protected-mode yes
  check_setting appendonly yes
  check_setting appendfsync everysec
  check_setting maxmemory-policy noeviction
  check_setting maxmemory 201326592
  echo "Redis authentication, persistence and memory checks passed"
'
