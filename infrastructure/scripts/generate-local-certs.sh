#!/bin/sh
set -eu

CERT_DIR="${CERT_DIR:-/etc/nginx/certs}"
CERT_FILE="$CERT_DIR/localhost.crt"
KEY_FILE="$CERT_DIR/localhost.key"

mkdir -p "$CERT_DIR"


if [ -s "$CERT_FILE" ] && [ -s "$KEY_FILE" ]; then
	echo "Local certificates already exist."
	exit 0
fi


umask 077
echo "Generating local TLS certificate..."


openssl req -x509 -nodes -days 365 \
	-newkey rsa:2048 \
	-keyout "$KEY_FILE" \
	-out "$CERT_FILE" \
	-subj "/CN=talentfit.tech" \
	-addext "subjectAltName=DNS:talentfit.tech,IP:127.0.0.1"

echo "Local TLS certificate generated."