import type { IncomingMessage, ServerResponse } from 'node:http';

// S3 원본에는 CORS 헤더가 없어 브라우저에서 직접 캔버스로 읽을 수 없다.
export default async function cropSource(req: IncomingMessage, res: ServerResponse) {
  const key = new URL(req.url || '/', 'http://localhost').searchParams.get('key');
  if (req.method !== 'GET' || !key || !/^[\da-f-]{36}-[^/\\]+$/i.test(key)) {
    res.writeHead(400).end();
    return;
  }

  try {
    const source = await fetch(
      'https://leetaesk-blog-bucket.s3.ap-northeast-2.amazonaws.com/images/' +
        encodeURIComponent(key),
      { redirect: 'error', signal: AbortSignal.timeout(15000) },
    );
    if (!source.ok) {
      res.writeHead(404).end();
      return;
    }
    const type = source.headers.get('content-type')?.split(';')[0];
    if (!type || !/^image\/(webp|jpeg|png|avif|gif)$/i.test(type)) {
      res.writeHead(415).end();
      return;
    }

    const body = Buffer.from(await source.arrayBuffer());
    res
      .writeHead(200, {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cache-Control': 'public, max-age=86400',
      })
      .end(body);
  } catch {
    res.writeHead(502).end();
  }
}
