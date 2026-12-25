import {
  WEB_CLIENT_IP_HEADER,
  WEB_PROXY_SECRET_HEADER,
  clientIpFromProxyHeaders,
  parseTrustProxy,
} from "@workspace/shared/utils/util.clientIp";

export type ClientIpEnv = {
  /** WEB_PROXY_SECRET: the same value as on the API. */
  secret?: string;
  /** WEB_TRUST_PROXY: the proxies in front of the web server (same values as TRUST_PROXY). */
  trustProxy?: string;
};

/**
 * The request headers for an API call, with the visitor's IP and the secret that proves this
 * server wrote it. Values the visitor sent are always dropped. Without a secret, or when the
 * IP cannot be known, nothing is added and the API uses the address it sees itself.
 */
export const withClientIp = (requestHeaders: Headers, { secret, trustProxy }: ClientIpEnv): Headers => {
  const headers = new Headers(requestHeaders);
  headers.delete(WEB_CLIENT_IP_HEADER);
  headers.delete(WEB_PROXY_SECRET_HEADER);

  const trust = parseTrustProxy(trustProxy);
  const ip = trust ? clientIpFromProxyHeaders(requestHeaders, trust) : undefined;
  if (secret && ip) {
    headers.set(WEB_CLIENT_IP_HEADER, ip);
    headers.set(WEB_PROXY_SECRET_HEADER, secret);
  }
  return headers;
};
