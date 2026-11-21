const DEFAULT_PORT = 3000;

export function getPort(value = process.env.PORT): number {
  if (value === undefined || value.trim() === "") {
    return DEFAULT_PORT;
  }

  const port : number = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  return port;
}

export function getTrustedProxyCidrs(value = process.env.TRUSTED_PROXY_CIDRS): string[] | false {
  if (value === undefined || value.trim() === "") {
    return false;
  }

  const trustedProxyCidrs = value.split(",").map(cidr => cidr.trim()).filter(Boolean);
  return trustedProxyCidrs.length > 0 ? trustedProxyCidrs : false;
}
