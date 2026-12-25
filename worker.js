// Runs only for the videos (see run_worker_first in wrangler.jsonc). Safari plays an MP4 only from a server that can
// send part of a file, and Cloudflare's static files are always sent whole. Everything else is served without this code.
export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request), headers = new Headers(res.headers);
    if (res.status === 200) headers.set('accept-ranges', 'bytes');
    const ask = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? ''), same = request.headers.get('if-range');
    if (res.status !== 200 || request.method !== 'GET' || !ask || (!ask[1] && !ask[2]) || (same && same !== headers.get('etag'))) return new Response(res.body, { status: res.status, headers });
    const file = await res.arrayBuffer(), size = file.byteLength;
    const from = ask[1] ? +ask[1] : Math.max(0, size - +ask[2]), to = ask[1] && ask[2] ? Math.min(+ask[2], size - 1) : size - 1;
    if (from > to) { headers.set('content-range', `bytes */${size}`); headers.delete('content-length'); return new Response(null, { status: 416, headers }); }
    headers.set('content-range', `bytes ${from}-${to}/${size}`); headers.set('content-length', String(to - from + 1));
    return new Response(new Uint8Array(file, from, to - from + 1), { status: 206, headers });
  },
};
