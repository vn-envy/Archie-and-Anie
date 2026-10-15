import type { NextConfig } from "next";

// Nothing may frame the site except the embed player at /e/{id}, which sets its own CSP with
// `frame-ancestors *`. vinext rejects look-ahead and nested groups in header sources, so "every
// path but /e/…" is spelled as four disjoint patterns: the root, not starting with e, exactly /e, or /e…
// followed by anything other than a slash, plus the root itself.
const noFraming=[
  {key:'X-Frame-Options',value:'DENY'},
  {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self' https://*.dodopayments.com"},
];

const basics=[
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'no-referrer'},
  {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
];

const nextConfig: NextConfig = {
  async headers(){return [
    // '/' is listed on its own in both: the other patterns need at least one character after the slash.
    ...['/:path*','/'].map(source=>({source,headers:basics})),
    ...['/','/:p([^e].*)','/e','/e:p([^/].*)'].map(source=>({source,headers:noFraming})),
  ];},
};

export default nextConfig;
