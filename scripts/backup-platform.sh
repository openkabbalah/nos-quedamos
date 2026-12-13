#!/usr/bin/env bash
# Ejecutar en un host seguro con cliente PostgreSQL 17 y servidor local aislado.
set -euo pipefail
umask 077
: "${SOURCE_DB:?Indicá la conexión de origen}" "${1:?Indicá un archivo nuevo}"
[[ ! -e "$1" ]] || exit 1
target="verify_platform_${RANDOM}_$$"
createdb "$target"
trap 'dropdb "$target"' EXIT
pg_dump -Fc --no-owner --no-acl --schema=public --schema=private --schema=auth --file="$1" "$SOURCE_DB"
psql -X -v ON_ERROR_STOP=1 "$target" -c 'create schema extensions;create extension btree_gist with schema extensions;'
pg_restore --clean --if-exists --exit-on-error --no-owner --no-acl --dbname="$target" "$1"
query="select count(*),coalesce(sum(total),0),(select count(*) from public.properties),(select count(*) from public.booking_units),(select count(*) from public.payments) from public.bookings"
source_counts=$(psql -XAt -v ON_ERROR_STOP=1 "$SOURCE_DB" -c "$query")
restored_counts=$(psql -XAt -v ON_ERROR_STOP=1 "$target" -c "$query")
[[ "$restored_counts" == "$source_counts" ]]
sha256sum "$1" > "$1.sha256"
sha256sum -c "$1.sha256"
