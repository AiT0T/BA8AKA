#!/usr/bin/env bash
set -euo pipefail
mkdir -p /srv/ba8aka-test/backups
chmod 700 /srv/ba8aka-test/backups
OUT="/srv/ba8aka-test/backups/data-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$OUT" -C /srv/ba8aka-test/shared data
chmod 600 "$OUT"
find /srv/ba8aka-test/backups -name 'data-*.tar.gz' -mtime +14 -delete
