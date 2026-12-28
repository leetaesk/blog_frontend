import { useCallback, useEffect, useRef, useState } from 'react';

import '@blocknote/core/fonts/inter.css';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';
import {
  FormattingToolbar,
  FormattingToolbarController,
  getFormattingToolbarItems,
  useBlockNoteEditor,
  useComponentsContext,
  useCreateBlockNote,
  useEditorState,
} from '@blocknote/react';
import { Crop } from 'lucide-react';

import { useUploadImage } from '@/features/images/images.hook';
import { compressImage } from '@/features/images/images.util';
import useThemeStore from '@/store/themeStore';

import ImageCropDialog from './ImageCropDialog';

type CropTarget = { id: string; url: string };

function CropButton({ onCrop }: { onCrop: (target: CropTarget) => void }) {
  const editor = useBlockNoteEditor();
  const components = useComponentsContext()!;
  const target = useEditorState({
    editor,
    selector: ({ editor }) => {
      const blocks = editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block];
      const block = blocks[0];
      return blocks.length === 1 && block?.type === 'image' && block.props.url
        ? { id: block.id, url: block.props.url }
        : null;
    },
  });
  if (!target) return null;
  return (
    <components.FormattingToolbar.Button
      className="bn-button"
      mainTooltip="이미지 자르기"
      label="이미지 자르기"
      icon={<Crop size={17} />}
      onClick={() => onCrop(target)}
    />
  );
}

interface PostEditorProps {
  /** 초기 본문 (HTML). 최초 마운트 시 1회만 에디터에 반영됩니다. */
  value: string;
  /** 본문이 바뀔 때마다 직렬화된 HTML을 전달합니다. */
  onChange: (html: string) => void;
}

// BlockNote는 일반 HTML의 빈 <p>를 건너뛴다. 불러올 때만 빈 문단을
// BlockNote 내부 형식으로 감싸서 줄바꿈 문자 없이 빈 블록으로 복원한다.
function preserveEmptyParagraphs(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const paragraph of template.content.querySelectorAll('p:empty')) {
    if (paragraph.parentNode !== template.content) continue;
    const block = document.createElement('div');
    block.dataset.contentType = 'paragraph';
    paragraph.classList.add('bn-inline-content');
    paragraph.replaceWith(block);
    block.append(paragraph);
  }
  return template.innerHTML;
}

/**
 * BlockNote 기반 노션 스타일 에디터.
 * - 슬래시(/) 메뉴, 블록 드래그, 이미지 클립보드 붙여넣기 지원
 * - 저장 포맷은 HTML (조회 페이지의 prose 렌더링과 호환)
 * - 이미지는 기존 압축 + S3 업로드 파이프라인을 재사용
 */
const PostEditor = ({ value, onChange }: PostEditorProps) => {
  const currentTheme = useThemeStore((s) => s.theme);
  const { mutateAsync: uploadImageAsync } = useUploadImage();

  // BlockNote 에디터가 파일을 받으면: 압축 → S3 업로드 → 반환된 URL을 이미지 블록에 사용
  const uploadFile = useCallback(
    async (file: File) => {
      const compressed = file.type.startsWith('image/') ? await compressImage(file) : file;
      return await uploadImageAsync(compressed);
    },
    [uploadImageAsync],
  );

  const editor = useCreateBlockNote({ uploadFile });
  const [target, setTarget] = useState<CropTarget | null>(null);
  const toolbar = useCallback(
    () => (
      <FormattingToolbar>
        <CropButton onCrop={setTarget} />
        {getFormattingToolbarItems()}
      </FormattingToolbar>
    ),
    [],
  );

  // 최초 1회: 전달받은 HTML을 블록으로 파싱해 에디터에 주입
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    let cancelled = false;
    (async () => {
      if (!value || !value.trim()) return;
      const blocks = await editor.tryParseHTMLToBlocks(preserveEmptyParagraphs(value));
      if (!cancelled) editor.replaceBlocks(editor.document, blocks);
    })();

    return () => {
      cancelled = true;
    };
  }, [editor, value]);

  // 내용 변경 시 HTML로 직렬화해 상위로 전달
  const handleChange = useCallback(async () => {
    const html = await editor.blocksToHTMLLossy(editor.document);
    onChange(html);
  }, [editor, onChange]);

  return (
    <div className="rounded-lg-md border-border bg-card overflow-hidden border">
      <BlockNoteView
        formattingToolbar={false}
        editor={editor}
        onChange={handleChange}
        theme={currentTheme === 'dark' ? 'dark' : 'light'}
      >
        <FormattingToolbarController formattingToolbar={toolbar} />
      </BlockNoteView>
      {target && (
        <ImageCropDialog
          url={target.url}
          onClose={() => {
            setTarget(null);
            editor.focus();
          }}
          onApply={async (file) => {
            const url = await uploadFile(file);
            const block = editor.getBlock(target.id);
            if (block?.type !== 'image' || block.props.url !== target.url)
              throw new Error('Image changed');
            editor.updateBlock(block, { type: 'image', props: { url } });
          }}
        />
      )}
    </div>
  );
};

export default PostEditor;
