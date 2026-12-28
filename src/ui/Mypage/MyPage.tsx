import { useState } from 'react';

import { Link } from 'react-router-dom';

import ChevronRightIcon from '@/assets/icons/ChevronRightIcon';
import { confirm } from '@/components/ConfirmToast';
import ProfileImage from '@/components/ProfileImage';
import { ROUTES } from '@/constants/routes';
import { useKakaoLogoutMutation } from '@/features/Auth/kakaoAuth.hook';
import useUserStore from '@/store/useUserStore';
import ArchiveLikedByMeSection from '@/ui/Mypage/components/ArchiveLikedByMeSection';
import CommentsCreatedByMeSection from '@/ui/Mypage/components/CommentsCreatedByMeSection';
import OpenMenuBar from '@/ui/Mypage/components/OpenMenuBar';
import PostVisibilitySection from '@/ui/Mypage/components/PostVisibilitySection';
import UpdateProfileSection from '@/ui/Mypage/components/UpdateProfileSection';

const MyPage = () => {
  const { userInfo } = useUserStore();

  const [isOpenUpdateProfile, setIsOpenUpdateProfile] = useState<boolean>(false);
  const [isOpenLikedPost, setIsOpenLikedPost] = useState<boolean>(false);
  const [isOpenpostedComment, setIsOpenpostedComment] = useState<boolean>(false);

  const [managePosts, setManagePosts] = useState(false);

  const { mutate: kakaoLogout } = useKakaoLogoutMutation();

  const handleLogout = async () => {
    const result = await confirm('정말 로그아웃 하시겠습니까?', '로그아웃', '취소');

    if (result) {
      kakaoLogout();
    }
  };

  return (
    <section className="mx-auto w-full max-w-4xl">
      <div className="bg-compWhite dark:bg-compDark my-2 rounded-lg p-5 shadow-md sm:my-10">
        {/* 1. 프로필 정보 섹션 */}
        <section className="mb-2 flex items-center gap-6 border-b border-gray-200 pb-6 sm:mb-10 dark:border-gray-700">
          <div className="h-24 w-24 overflow-hidden rounded-full">
            <ProfileImage src={userInfo?.profileImageUrl} alt={'프로필사진'} />
          </div>

          <div className="flex flex-col items-baseline">
            {/* [수정] dark:text-gray-100 -> dark:text-textWhite */}
            <h2 className="dark:text-textWhite text-3xl font-bold text-gray-800">
              {userInfo?.nickname}
            </h2>
            <p className="mt-1 text-lg text-gray-500 capitalize dark:text-gray-400">
              {userInfo?.role}
            </p>
          </div>
        </section>

        {/* 2. 메뉴 목록 섹션 */}
        <section>
          <ul className="space-y-2">
            {userInfo?.role === 'admin' && (
              <li>
                <Link
                  to={ROUTES.ADMIN_USERS}
                  className="text-textDark dark:text-textWhite flex items-center gap-4 rounded-md p-4 text-2xl font-semibold hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <ChevronRightIcon />
                  유저 관리
                </Link>
                <OpenMenuBar title="게시글 공개 설정" isOpen={managePosts} onClick={setManagePosts}>
                  {managePosts && <PostVisibilitySection />}
                </OpenMenuBar>
              </li>
            )}
            <li>
              <OpenMenuBar
                title={'프로필 수정'}
                isOpen={isOpenUpdateProfile}
                onClick={setIsOpenUpdateProfile}
              >
                <UpdateProfileSection />
              </OpenMenuBar>
            </li>
            <li>
              <OpenMenuBar
                title={'좋아요 한 글'}
                isOpen={isOpenLikedPost}
                onClick={setIsOpenLikedPost}
              >
                <ArchiveLikedByMeSection />
              </OpenMenuBar>
            </li>
            <li>
              <OpenMenuBar
                title={'내가 쓴 댓글'}
                isOpen={isOpenpostedComment}
                onClick={setIsOpenpostedComment}
              >
                <CommentsCreatedByMeSection />
              </OpenMenuBar>
            </li>
          </ul>
        </section>

        {/* 3. 로그아웃 버튼 */}
        <div className="mt-10 border-t border-gray-200 pt-6 text-right dark:border-gray-700">
          <button
            onClick={handleLogout}
            className="dark:text-textWhite dark:border-compWhite rounded-md border border-red-500 px-5 py-2 font-bold text-red-500 transition-colors duration-200 hover:bg-red-500 hover:text-white"
          >
            로그아웃
          </button>
        </div>
      </div>
    </section>
  );
};

export default MyPage;
