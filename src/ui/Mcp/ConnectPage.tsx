import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { axiosPrivateInstance } from '@/lib/axiosInstance';
import useUserStore from '@/store/useUserStore';

export default function ConnectPage() {
  const { hash, pathname } = useLocation();
  const user = useUserStore((state) => state.userInfo);
  const id = hash.slice(1);
  const valid = /^[A-Za-z0-9_-]{43}$/.test(id);
  const url = `/api/mcp/consent/${id}`;
  const request = useQuery({
    queryKey: ['mcpConsent', id],
    enabled: valid && user?.role === 'admin',
    retry: false,
    gcTime: 0,
    queryFn: async () =>
      (await axiosPrivateInstance.get<{ name: string | null; destination: string }>(url)).data,
  });
  const decision = useMutation({
    mutationFn: async (approve: boolean) =>
      (await axiosPrivateInstance.post<{ redirect: string }>(url, { approve })).data,
    onSuccess: ({ redirect }) => window.location.replace(redirect),
  });

  let body;
  if (!valid) {
    body = <p>연결 요청을 찾을 수 없습니다. MCP 클라이언트에서 로그인을 다시 시작해주세요.</p>;
  } else if (!user) {
    body = (
      <>
        <p>게시글 관리 권한을 승인하려면 블로그 관리자 계정으로 로그인해주세요.</p>
        <Link
          className="underline"
          to={ROUTES.LOGIN}
          onClick={() => sessionStorage.setItem('loginRedirectUrl', pathname + hash)}
        >
          카카오로 로그인
        </Link>
      </>
    );
  } else if (user.role !== 'admin') {
    body = (
      <p>
        현재 계정에는 게시글 관리 권한이 없습니다. 마이페이지에서 로그아웃한 뒤 관리자 계정으로 다시
        연결해주세요.
      </p>
    );
  } else if (request.isError) {
    body = <p role="alert">{request.error.message} MCP 클라이언트에서 연결을 다시 시작해주세요.</p>;
  } else if (!request.data) {
    body = <p role="status">연결 요청을 확인하는 중입니다.</p>;
  } else {
    body = (
      <>
        <p>
          <strong>{request.data.name || 'MCP 클라이언트'}</strong>에서 게시글 관리 권한을
          요청했습니다.
        </p>
        <dl className="space-y-3">
          <div>
            <dt className="font-semibold">승인 결과를 받을 주소</dt>
            <dd className="break-all">{request.data.destination}</dd>
          </div>
          <div>
            <dt className="font-semibold">허용할 작업</dt>
            <dd>비공개 글을 포함한 제목 조회, 게시글 단건·일괄 공개 상태 변경</dd>
          </div>
          <div>
            <dt className="font-semibold">유효 시간</dt>
            <dd>접근 토큰 발급 후 6개월</dd>
          </div>
        </dl>
        {decision.isError && <p role="alert">{decision.error.message}</p>}
        <fieldset
          disabled={decision.isPending || decision.isSuccess}
          className="flex flex-wrap gap-2"
        >
          <button className="rounded-md border px-4 py-2" onClick={() => decision.mutate(false)}>
            거절
          </button>
          <button
            className="rounded-md bg-gray-900 px-4 py-2 text-white dark:bg-white dark:text-gray-900"
            onClick={() => decision.mutate(true)}
          >
            연결 승인
          </button>
        </fieldset>
      </>
    );
  }
  return (
    <main className="bg-compWhite dark:bg-compDark dark:text-textWhite mx-auto my-8 w-full max-w-xl space-y-5 rounded-lg p-5">
      <h1 className="text-2xl font-bold">블로그 MCP 연결</h1>
      {body}
    </main>
  );
}
