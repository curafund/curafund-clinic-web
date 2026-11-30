/**
 * The Content-Security-Policy sent with every page (proxy.ts). Scripts and
 * styles run only with the request's nonce; the page may connect only to
 * itself and the Stellar RPC. See docs/standards/06-security-checklist.md.
 */
export function contentSecurityPolicy(nonce: string, rpcUrl: string, development: boolean): string {
  if (!/^[A-Za-z0-9+/=]{16,}$/.test(nonce)) throw new Error("The CSP nonce must be at least 16 base64 characters");
  const rpcOrigin = new URL(rpcUrl).origin;
  const directives = [
    "default-src 'self'",
    // React needs eval only in development, for its error overlays.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // The camera preview for the patient's QR code.
    "media-src 'self' blob:",
    `connect-src 'self' ${rpcOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(development ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}
