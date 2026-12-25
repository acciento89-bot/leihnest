export function isSameOrigin(request:Request) {
  const origin=request.headers.get("origin");
  const base=new URL(process.env.PUBLIC_URL??"https://leihnest.de");
  const allowed=new Set([base.origin]);
  // Never trust the incoming Host header for allowed origins.
  // Never derive trusted origins from Host or X-Forwarded-Host.
  if(base.protocol==="https:"&&!base.port&&["leihnest.de","www.leihnest.de"].includes(base.hostname)){
    allowed.add("https://leihnest.de");
    allowed.add("https://www.leihnest.de");
  }
  return origin!==null && allowed.has(origin) &&
    !["cross-site","none"].includes(request.headers.get("sec-fetch-site")??"");
}
