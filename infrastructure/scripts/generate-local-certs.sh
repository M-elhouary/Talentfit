#!/bin/sh

#this line ensures that the script exits immediately if a command exits with a non-zero status, and treats unset variables as an error when substituting.
set -eu

# this part hold named arguments for the script, if any are provided
CERT_DIR="${CERT_DIR:-/etc/nginx/certs}"
CERT_FILE="$CERT_DIR/localhost.crt"
KEY_FILE="$CERT_DIR/localhost.key"

#creat folder if it does not exist
mkdir -p "$CERT_DIR"


# check if the certificate and key files already exist
if [ -s "$CERT_FILE" ] && [ -s "$KEY_FILE" ]; then
	echo "Local certificates already exist."
	exit 0
fi


# set restrictive permissions for the generated files
umask 077

echo "Generating local TLS certificate..."


# generate a self-signed certificate and private key using OpenSSL
openssl req -x509 -nodes -days 365 \
	-newkey rsa:2048 \
	-keyout "$KEY_FILE" \
	-out "$CERT_FILE" \
	-subj "/CN=talentfit.tech" \
	-addext "subjectAltName=DNS:talentfit.tech,IP:127.0.0.1"

echo "Local TLS certificate generated."
