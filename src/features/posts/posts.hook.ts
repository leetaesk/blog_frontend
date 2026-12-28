import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { QUERY_KEY } from '@/constants/queryKey';
import { urlFor } from '@/constants/routes';
import {
  createDraft,
  deleteDraft,
  deletePostById,
  getDrafts,
  getPostById,
  getPostForEdit,
  patchPostById,
  postPost,
  updateDraft,
} from '@/features/posts/posts.api';
import type { DraftPayload } from '@/features/posts/posts.dto';
import type {
  DeletePostRequestDto,
  GetPostByIdRequestDto,
  GetPostForEditRequestDto,
  UpdatePostRequestDto,
} from '@/features/posts/posts.dto';

/**
 * 게시글 상세 조회
 * loader 사용 - params에 initial Data 추가
 */
export const useGetPostById = (params: GetPostByIdRequestDto) => {
  return useQuery({
    queryKey: QUERY_KEY.posts.BY_POST_ID(params.postId),
    queryFn: () => getPostById(params),
    initialData: params.initialData,
    refetchOnMount: !params.initialData,
    refetchOnWindowFocus: (query) => query.state.data?.visibility === 'friends',
    enabled: !!params.postId && !isNaN(params.postId),
  });
};

/**
 * 게시글 수정
 */
export const useUpdatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: UpdatePostRequestDto) => patchPostById(params),

    onSuccess: (data) => {
      // 게시글 쿼리 갱신
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.BY_POST_ID(data.postId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.FOR_EDIT(data.postId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.category.INDEX });
      queryClient.invalidateQueries({ queryKey: ['postVisibility'] });
      // archive 갱신
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.ALL });
      // alert 후 archive로 이동
    },
    onError: () => {
      alert('게시글 수정 실패');
    },
  });
};

/**
 * 게시글 삭제
 */
export const useDeletePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: DeletePostRequestDto) => deletePostById(params),

    onSuccess: () => {
      // 삭제된 게시글의 상세 쿼리 캐시를 즉시삭제
      // 삭제 시 쿼리 제거 => 존재하지 않는 post Get 요청 에러로 인해 removeQuery 제거
      // 메모리에 잠시 남아있지만 페이지 재접속시 refetch => 에러 뜨면 리다이렉트 플로우
      // queryClient.removeQueries({ queryKey: QUERY_KEY.posts.BY_POST_ID(data.postId) });

      // archive 갱신
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.ALL });
    },
    onError: () => {
      alert('게시글 삭제 중 오류 발생');
    },
  });
};

/**
 * 수정용 post get
 */
export const useGetPostForEdit = (params: GetPostForEditRequestDto) => {
  return useQuery({
    queryKey: QUERY_KEY.posts.FOR_EDIT(params.postId),
    queryFn: () => getPostForEdit(params),
    enabled: !!params.postId && !isNaN(params.postId),
  });
};

/**
 * 게시글 작성
 */
export const usePostPost = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: postPost,

    onSuccess: (data) => {
      toast.success(`게시글 작성이 완료되었습니다!`);
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.ALL });
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.category.INDEX });
      navigate(urlFor.postDetail(data.postId));
    },

    onError: (error) => {
      alert(`게시글 등록에 실패했습니다: ${error.message}`);
    },
  });
};

/**
 * 내 임시글 목록 조회.
 * - retry: false → 백엔드 미구현/임시글 없음(404)일 때 재시도하지 않음
 */
export const useGetDrafts = () => {
  return useQuery({
    queryKey: QUERY_KEY.posts.DRAFTS,
    queryFn: getDrafts,
    retry: false,
    refetchOnWindowFocus: false,
  });
};

/**
 * 임시글 저장. draftId가 있으면 수정, 없으면 새로 생성한다.
 * @returns 항상 { id, updatedAt } 형태
 */
export const useSaveDraft = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { draftId: number | null; payload: DraftPayload }) => {
      if (vars.draftId) {
        const result = await updateDraft({ draftId: vars.draftId, payload: vars.payload });
        return { id: vars.draftId, updatedAt: result.updatedAt };
      }
      return await createDraft(vars.payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.DRAFTS });
    },
  });
};

/**
 * 임시글 삭제 (목록에서 삭제 또는 발행 성공 후 호출).
 */
export const useDeleteDraft = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY.posts.DRAFTS });
    },
  });
};
