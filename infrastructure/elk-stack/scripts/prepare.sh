#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m json.tool elasticsearch/config/service-logs-template.json >/dev/null
umask 077
mkdir -p .runtime
cd .runtime
if [[ ! -s writer.env ]]; then
  echo "TF_WRITER_PASSWORD=$(openssl rand -hex 32)" > writer.env
fi
if [[ ! -s kibana.env ]]; then
  for key in XPACK_SECURITY_ENCRYPTIONKEY XPACK_ENCRYPTEDSAVEDOBJECTS_ENCRYPTIONKEY XPACK_REPORTING_ENCRYPTIONKEY; do
    echo "$key=$(openssl rand -hex 32)"
  done > kibana.env
fi
chmod 700 .
