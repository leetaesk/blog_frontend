// S3 원본에는 CORS 헤더가 없어 브라우저에서 직접 캔버스로 읽을 수 없다.
export const config = { runtime: 'edge' };

export default async function cropSource(request: Request) {
  const key = new URL(request.url).searchParams.get('key');
  if (request.method !== 'GET' || !key || !/^[\da-f-]{36}-[^/\\]+$/i.test(key)) {
    return new Response(null, { status: 400 });
  }

  const source = await fetch(
    'https://leetaesk-blog-bucket.s3.ap-northeast-2.amazonaws.com/images/' +
      encodeURIComponent(key),
    { redirect: 'error' },
  );
  if (!source.ok) return new Response(null, { status: 404 });
  const type = source.headers.get('content-type')?.split(';')[0];
  if (!type || !/^image\/(webp|jpeg|png|avif|gif)$/i.test(type)) {
    return new Response(null, { status: 415 });
  }

  return new Response(source.body, {
    headers: {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
