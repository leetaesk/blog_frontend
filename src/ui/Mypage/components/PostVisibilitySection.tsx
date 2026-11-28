import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { axiosPrivateInstance } from '@/lib/axiosInstance';

type Post = { id: number; title: string; isPrivate: boolean };
type Page = { posts: Post[]; nextBeforeId: number | null };
const url = '/api/posts/visibility';
const button = 'rounded-md border border-current px-3 py-2 text-sm disabled:opacity-40';

export default function PostVisibilitySection() {
  const [history, setHistory] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const beforeId = history[history.length - 1];
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ['postVisibility', beforeId],
    queryFn: async () => (await axiosPrivateInstance.get<Page>(url, { params: { beforeId } })).data,
    gcTime: 0,
  });
  const update = useMutation({
    mutationFn: async (isPrivate: boolean) =>
      (
        await axiosPrivateInstance.patch<{ changedCount: number }>(url, {
          postIds: selected,
          isPrivate,
        })
      ).data,
    onSuccess: async ({ changedCount }, isPrivate) => {
      setSelected([]);
      toast.success(`${changedCount}개 글을 ${isPrivate ? '비공개' : '공개'}로 변경했습니다.`);
      await client.invalidateQueries({
        predicate: ({ queryKey }) =>
          ['postVisibility', 'posts', 'post', 'comments', 'categories'].includes(
            String(queryKey[0]),
          ),
      });
    },
    onError: (error) => toast.error(error.message),
  });
  const posts = list.data?.posts ?? [];
  const allSelected = posts.length > 0 && posts.every((post) => selected.includes(post.id));
  const pageChange = (pages: number[]) => {
    setSelected([]);
    setHistory(pages);
  };
  if (list.isPending)
    return (
      <p role="status" className="p-4">
        게시글을 불러오는 중입니다.
      </p>
    );
  if (list.isError)
    return (
      <div className="p-4">
        게시글을 불러오지 못했습니다.{' '}
        <button className={button} onClick={() => list.refetch()}>
          다시 시도
        </button>
      </div>
    );

  return (
    <fieldset disabled={update.isPending} className="min-w-0 px-4 pb-4 dark:text-gray-100">
      <legend className="sr-only">공개 상태를 변경할 게시글 선택</legend>
      {posts.length ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b py-2">
            <label className="flex items-center gap-2 py-2 text-sm">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? [] : posts.map((post) => post.id))}
              />
              이 페이지 전체 선택
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span aria-live="polite" className="text-sm">
                {selected.length}개 선택
              </span>
              {[true, false].map((isPrivate) => (
                <button
                  key={String(isPrivate)}
                  className={button}
                  disabled={
                    !posts.some(
                      (post) => selected.includes(post.id) && post.isPrivate !== isPrivate,
                    )
                  }
                  onClick={() => {
                    const label = isPrivate ? '비공개' : '공개';
                    if (
                      window.confirm(`선택한 게시글 ${selected.length}개를 ${label}로 설정할까요?`)
                    )
                      update.mutate(isPrivate);
                  }}
                >
                  {isPrivate ? '비공개로' : '공개로'}
                </button>
              ))}
            </div>
          </div>
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {posts.map((post) => (
              <li key={post.id}>
                <label className="flex cursor-pointer items-baseline gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(post.id)}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? [...selected, post.id]
                          : selected.filter((id) => id !== post.id),
                      )
                    }
                  />
                  <span className="min-w-0 flex-1 break-words">{post.title}</span>
                  <span className="shrink-0 text-sm text-gray-600 dark:text-gray-300">
                    {post.isPrivate ? '비공개' : '공개'}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="py-3">이 페이지에 게시글이 없습니다.</p>
      )}
      {(history.length > 0 || list.data.nextBeforeId !== null) && (
        <nav aria-label="게시글 관리 페이지" className="mt-3 flex gap-2">
          <button
            className={button}
            disabled={!history.length}
            onClick={() => pageChange(history.slice(0, -1))}
          >
            이전
          </button>
          <button
            className={button}
            disabled={list.data.nextBeforeId === null}
            onClick={() => {
              if (list.data.nextBeforeId !== null) pageChange([...history, list.data.nextBeforeId]);
            }}
          >
            다음
          </button>
        </nav>
      )}
    </fieldset>
  );
}
