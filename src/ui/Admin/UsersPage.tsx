import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowLeft, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, Navigate } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { axiosPrivateInstance } from '@/lib/axiosInstance';
import useUserStore from '@/store/useUserStore';

type Member = {
  id: number;
  nickname: string;
  email: string | null;
  role: 'admin' | 'user';
  isFriend: boolean;
};
type Page = { users: Member[]; hasNext: boolean };
const endpoint = '/api/users/admin';
const button =
  'min-h-11 rounded-md border border-border px-4 font-medium hover:bg-secondary disabled:opacity-50';

export default function UsersPage() {
  const admin = useUserStore((s) => s.userInfo?.role === 'admin');
  const [search, setSearch] = useState('');
  const [friends, setFriends] = useState(false);
  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ['adminUsers', search, friends, page],
    queryFn: async ({ signal }) =>
      (
        await axiosPrivateInstance.get<Page>(endpoint, {
          params: { search, friends, page },
          signal,
        })
      ).data,
    enabled: admin,
    retry: false,
    gcTime: 0,
  });
  const update = useMutation({
    mutationFn: async (user: Member) =>
      axiosPrivateInstance.patch(endpoint + '/' + user.id + '/friend', {
        isFriend: !user.isFriend,
      }),
    onSuccess: async (_, user) => {
      toast.success(
        user.nickname +
          (user.isFriend ? ' 님을 친구에서 해제했습니다.' : ' 님을 친구로 지정했습니다.'),
      );
      if (friends && page > 1 && list.data?.users.length === 1) setPage(page - 1);
      await client.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: () => toast.error('친구 설정을 변경하지 못했습니다. 다시 시도해 주세요.'),
  });
  if (!admin) return <Navigate to="/" replace />;
  return (
    <section className="text-foreground mx-auto my-6 w-full max-w-4xl px-4 sm:my-12">
      <Link className="inline-flex items-center gap-2 py-2 hover:underline" to={ROUTES.MYPAGE}>
        <ArrowLeft size={16} />
        마이페이지
      </Link>
      <h1 className="mt-4 text-3xl font-bold">유저 관리</h1>
      <p className="mt-2 mb-6">
        친구로 지정한 회원은 이전에 작성한 글을 포함해 모든 친구 공개 글을 읽을 수 있습니다.
      </p>
      <fieldset disabled={update.isPending} className="min-w-0">
        <legend className="sr-only">회원 검색 및 친구 설정</legend>
        <div className="border-border flex flex-wrap items-center gap-x-5 gap-y-2 border-b pb-4">
          <label className="relative grow">
            <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2" aria-hidden />
            <input
              type="search"
              aria-label="회원 검색"
              placeholder="닉네임, 이메일 또는 회원 번호"
              maxLength={100}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="border-border bg-background min-h-12 w-full rounded-md border pr-3 pl-10 text-base"
            />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={friends}
              onChange={(e) => {
                setFriends(e.target.checked);
                setPage(1);
              }}
            />
            친구만 보기
          </label>
        </div>
        {list.isPending ? (
          <p className="py-8" role="status">
            회원 목록을 불러오는 중입니다.
          </p>
        ) : list.isError ? (
          <div role="alert" className="py-8">
            회원 목록을 불러오지 못했습니다.{' '}
            <button className={button} onClick={() => list.refetch()}>
              다시 시도
            </button>
          </div>
        ) : !list.data.users.length ? (
          <p className="py-8">
            {search
              ? '일치하는 회원이 없습니다. 검색어를 바꿔 보세요.'
              : friends
                ? '지정한 친구가 없습니다. 친구만 보기를 해제하고 회원을 선택해 주세요.'
                : '아직 가입한 회원이 없습니다.'}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {list.data.users.map((user) => (
              <li key={user.id} className="flex items-center justify-between gap-3 py-4">
                <div className="min-w-0 break-words">
                  <strong className="text-lg">{user.nickname}</strong>{' '}
                  <span className="text-sm text-gray-600 dark:text-gray-300">#{user.id}</span>
                  {user.email && (
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{user.email}</p>
                  )}
                </div>
                {user.role === 'admin' ? (
                  <span className="shrink-0 px-4">관리자</span>
                ) : (
                  <button
                    className={clsx(
                      button,
                      'shrink-0',
                      !user.isFriend &&
                        'bg-primary text-primary-foreground hover:bg-primary hover:opacity-90',
                    )}
                    aria-label={
                      user.nickname + ' #' + user.id + (user.isFriend ? ' 친구 해제' : ' 친구 지정')
                    }
                    onClick={() => {
                      const action = user.isFriend
                        ? '친구에서 해제할까요? 이 회원은 친구 공개 글을 더 이상 읽을 수 없습니다.'
                        : '친구로 지정할까요? 이 회원은 모든 친구 공개 글을 읽을 수 있습니다.';
                      if (window.confirm(user.nickname + ' (#' + user.id + ') 님을 ' + action))
                        update.mutate(user);
                    }}
                  >
                    {update.isPending && update.variables.id === user.id
                      ? '변경 중…'
                      : user.isFriend
                        ? '친구 해제'
                        : '친구 지정'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {(page > 1 || list.data?.hasNext) && (
          <nav
            aria-label="회원 목록 페이지"
            className="mt-4 flex items-center justify-center gap-4"
          >
            <button className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>
              이전
            </button>
            {page}
            <button
              className={button}
              disabled={!list.data?.hasNext}
              onClick={() => setPage(page + 1)}
            >
              다음
            </button>
          </nav>
        )}
      </fieldset>
    </section>
  );
}
