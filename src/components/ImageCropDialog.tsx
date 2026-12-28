import { useEffect, useRef, useState } from 'react';

import ReactCrop, { type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

const initialCrop: PercentCrop = { unit: '%', x: 10, y: 10, width: 80, height: 80 };

function imageSource(url: string) {
  const bucket = 'https://leetaesk-blog-bucket.s3.ap-northeast-2.amazonaws.com/images/';
  if (!url.startsWith(bucket)) return url;
  const key = new URL(url).pathname.slice('/images/'.length);
  return '/api/crop-source?key=' + key.replace(/[+&]/g, encodeURIComponent);
}

function cropFile(image: HTMLImageElement, crop: PercentCrop) {
  const canvas = document.createElement('canvas');
  const x = Math.round((image.naturalWidth * crop.x) / 100);
  const y = Math.round((image.naturalHeight * crop.y) / 100);
  canvas.width = Math.min(
    image.naturalWidth - x,
    Math.round((image.naturalWidth * crop.width) / 100),
  );
  canvas.height = Math.min(
    image.naturalHeight - y,
    Math.round((image.naturalHeight * crop.height) / 100),
  );
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.width || !canvas.height) throw new Error('Invalid crop');
  ctx.drawImage(image, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob((blob) =>
      blob
        ? resolve(new File([blob], 'crop.png', { type: blob.type }))
        : reject(new Error('Encoding failed')),
    );
  });
}

interface Props {
  url: string;
  onApply: (file: File) => Promise<void>;
  onClose: () => void;
}

export default function ImageCropDialog({ url, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState(initialCrop);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'saving'>('loading');
  const [error, setError] = useState('');
  const saving = status === 'saving';

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  async function apply() {
    if (!image.current || status !== 'ready') return;
    setStatus('saving');
    setError('');
    try {
      await onApply(await cropFile(image.current, crop));
      onClose();
    } catch {
      setError('자른 이미지를 저장하지 못했어요. 다시 시도해 주세요.');
      setStatus('ready');
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="crop-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="bg-background text-foreground m-auto w-[min(94vw,48rem)] rounded-xl p-5 backdrop:bg-black/65"
    >
      <h2 id="crop-title" className="mb-3 text-lg font-semibold">
        이미지 자르기
      </h2>
      <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-md bg-black/90 text-white">
        {status === 'loading' && <p role="status">이미지를 불러오는 중…</p>}
        {status === 'error' ? (
          <p role="alert" className="p-4">
            이미지를 읽을 수 없어요. 원본 파일을 다시 첨부해 주세요.
          </p>
        ) : (
          <ReactCrop
            className="max-h-[58dvh] [&_.ReactCrop__crop-selection]:animate-none"
            crop={status === 'loading' ? undefined : crop}
            onChange={(_, percent) => setCrop(percent)}
            disabled={saving}
            keepSelection
            ruleOfThirds
            minWidth={8}
            minHeight={8}
          >
            <img
              ref={image}
              crossOrigin="anonymous"
              src={imageSource(url)}
              alt="자르기 원본"
              onLoad={() => setStatus('ready')}
              onError={() => setStatus('error')}
            />
          </ReactCrop>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3">
          {error}
        </p>
      )}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          className="mr-auto min-h-11 px-2 underline underline-offset-4 disabled:opacity-50"
          disabled={status !== 'ready'}
          onClick={() => setCrop({ ...initialCrop, x: 0, y: 0, width: 100, height: 100 })}
        >
          전체 선택
        </button>
        <button
          type="button"
          className="hover:bg-secondary min-h-11 rounded-md px-4"
          onClick={onClose}
          disabled={saving}
        >
          취소
        </button>
        <button
          type="button"
          className="bg-primary text-primary-foreground min-h-11 rounded-md px-5 font-semibold disabled:opacity-50"
          onClick={apply}
          disabled={status !== 'ready' || !crop.width || !crop.height}
        >
          {saving ? '저장 중…' : '적용'}
        </button>
      </div>
    </dialog>
  );
}
