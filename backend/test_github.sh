#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -z "${GITHUB_PAT:-}" && -f "${SCRIPT_DIR}/.env" ]]; then
    set -a
    source "${SCRIPT_DIR}/.env"
    set +a
fi

if [[ -z "${GITHUB_PAT:-}" ]]; then
    echo "GITHUB_PAT is not configured."
    exit 1
fi

curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${GITHUB_PAT}" \
    https://api.github.com/user
