import { WithdrawFlow } from "./_components/withdraw-flow";

/**
 * 회원 탈퇴. 본인 확인(일반 계정은 비밀번호, 소셜 계정은 이메일 인증) → 확인
 * 모달 → 탈퇴 요청 순으로 진행한다. 세션이 끊기면 앱바 없는 로그인 유도 화면으로
 * 바뀌므로 앱바와 레이아웃도 클라이언트 컴포넌트(WithdrawFlow)가 조립한다.
 */
export default function WithdrawPage() {
  return <WithdrawFlow />;
}
