"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { TextField } from "@/shared/components/text-field";
import { PasswordField } from "@/shared/components/password-field";
import { CtaButton } from "@/shared/components/cta-button";
import { AnimatedToast } from "@/shared/components/toast";
import { useLogin } from "@/shared/hooks/useLogin";
import {
  OAUTH_DUPLICATE_EMAIL_VALUE,
  OAUTH_ERROR_VALUE,
  oauthStartPath,
  type OAuthProvider,
} from "@/shared/constants/oauth";
import {
  isPreviousPage,
  loginPath,
  toSafeNextPath,
} from "@/shared/lib/login-next";
import { GoogleLoginButton } from "./_components/google-login-button";
import { InAppBrowserNotice } from "./_components/in-app-browser-notice";
import { KakaoLoginButton } from "./_components/kakao-login-button";
import { cn } from "cn";

// 로그인 입력값. 계약(LoginRequest)은 두 값 모두 1자 이상만 요구하지만,
// 이메일 형식 검증은 화면 스펙(docs/spec/auth.md · 로그인)이 요구한다.
const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
type LoginValues = z.infer<typeof loginSchema>;

// 상단 에러 토스트 문구(docs/spec/auth.md).
const EMAIL_ERROR_MESSAGE = "이메일 형식을 확인해 주세요";
const LOGIN_ERROR_MESSAGE =
  "이메일 주소 또는 비밀번호를 확인한 후 다시 시도해 주세요";
// 이메일·비밀번호로 이미 가입된 이메일로 소셜 로그인을 시도한 경우(오너 지정 문구).
const DUPLICATE_EMAIL_ERROR_MESSAGE =
  "가입된 이메일이에요. 비밀번호로 로그인해 주세요";
// 비밀번호 변경 후 로그아웃되어 넘어온 경우(/password/update → /login?notice=...)
// 띄우는 성공 토스트(오너 지정 문구).
const PASSWORD_CHANGED_NOTICE = "password-changed";
const PASSWORD_CHANGED_MESSAGE =
  "비밀번호를 변경했습니다. 다시 로그인 해주세요";
// 인앱 브라우저 안내에서 주소를 복사했을 때. 상세 화면의 주소 복사와 같은 문구다.
const COPIED_MESSAGE = "주소를 복사 했습니다";
const COPY_ERROR_MESSAGE = "예상치 못한 오류가 발생했습니다";
const SUCCESS_MESSAGES = [PASSWORD_CHANGED_MESSAGE, COPIED_MESSAGE];
const TOAST_ID = "login-error-toast";

// 소셜 로그인 실패 사유(/oauth/callback → /login?error=...)별 토스트 문구.
// 스펙에 일반 소셜 실패 문구가 없어 로그인 실패 토스트를 그대로 쓴다(오너 결정).
const SOCIAL_ERROR_MESSAGES: Record<string, string> = {
  [OAUTH_ERROR_VALUE]: LOGIN_ERROR_MESSAGE,
  [OAUTH_DUPLICATE_EMAIL_VALUE]: DUPLICATE_EMAIL_ERROR_MESSAGE,
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const router = useRouter();
  const { login } = useLogin();

  // 소셜 로그인 실패로 되돌아온 경우(/oauth/callback → /login?error=...).
  // next는 로그인이 필요해 넘어온 화면이다. 주소에 있는 값이라 앱 안의 경로만 쓴다.
  const {
    error: socialError,
    notice,
    next: nextParam,
  } = React.use(searchParams);
  const next = toSafeNextPath(nextParam);
  const socialErrorMessage =
    typeof socialError === "string"
      ? (SOCIAL_ERROR_MESSAGES[socialError] ?? null)
      : null;
  const noticeMessage =
    notice === PASSWORD_CHANGED_NOTICE ? PASSWORD_CHANGED_MESSAGE : null;

  const {
    register,
    handleSubmit,
    trigger,
    setFocus,
    formState: { isValid, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  // 이메일 검증 실패 상태(테두리 error 색)와 상단 에러 토스트.
  const [emailInvalid, setEmailInvalid] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(
    socialErrorMessage ?? noticeMessage,
  );

  // 실패 사유·안내는 한 번만 보여준다. 읽은 즉시 주소에서 지워 새로고침·재진입
  // 시 토스트가 다시 뜨지 않게 한다. 히스토리를 늘리지 않도록 replace한다.
  React.useEffect(() => {
    if (socialError === undefined && notice === undefined) return;
    window.history.replaceState(null, "", loginPath(next));
  }, [socialError, notice, next]);

  // 토스트는 잠시 후 자동으로 사라진다.
  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const emailReg = register("email");

  // 블러 시 이메일 형식을 검증한다. 값이 있는데 형식이 틀리면
  // 포커스를 다시 이메일 인풋으로 돌리고 상단에 에러 토스트를 띄운다.
  const handleEmailBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    emailReg.onBlur(e);
    if (!e.target.value) {
      setEmailInvalid(false);
      return;
    }
    const ok = await trigger("email");
    if (ok) {
      setEmailInvalid(false);
      return;
    }
    setEmailInvalid(true);
    setToast(EMAIL_ERROR_MESSAGE);
    setFocus("email");
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login(values);
    } catch {
      // 실패하면 이메일 인풋에 포커스가 들어가고 테두리는 error 색(destructive)이 되며
      // 상단에 에러 토스트를 띄운다(docs/spec/auth.md · 로그인 5).
      setEmailInvalid(true);
      setToast(LOGIN_ERROR_MESSAGE);
      setFocus("email");
      return;
    }
    if (!next) {
      // 뒤로가기로 로그인 화면에 돌아오지 않도록 replace로 이동한다.
      router.replace("/");
    } else if (isPreviousPage(next)) {
      // 앱 안에서 넘어왔으면 보던 화면이 이미 히스토리에 있다. 새로 이동하면
      // 뒤로가기를 눌러도 같은 화면이 한 번 더 나온다.
      router.back();
    } else {
      // 가드(proxy.ts)가 보낸 경우. 라우터가 "next는 로그인 화면으로 간다"는
      // 응답을 기억하고 있어, router.replace로는 로그인 화면에 그대로 머문다.
      window.location.replace(next);
    }
  });

  // 소셜 로그인 시작. 백엔드 → 구글·카카오로 이어지는 302 체인을 타야 하므로
  // 라우터 이동이 아니라 전체 페이지 이동이다. 성공하면 백엔드가
  // /oauth/callback으로 되돌려 보내고, 거기서 토큰 교환까지 끝난다.
  const startSocialLogin = (provider: OAuthProvider) => {
    window.location.href = oauthStartPath(provider, next);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      {/* 상단 토스트: 위에서 스르륵 내려왔다가 일정 시간 뒤 다시 올라가 사라진다.
          SUCCESS_MESSAGES만 success, 나머지는 error다. */}
      <AnimatedToast
        open={!!toast}
        message={toast ?? ""}
        variant={
          toast && SUCCESS_MESSAGES.includes(toast) ? "success" : "error"
        }
        id={TOAST_ID}
      />

      <header className="flex h-17 items-center px-4">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="뒤로 가기"
          className="-ml-2.5 flex size-11 items-center justify-center rounded-full text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
        >
          <ChevronLeft size={24} />
        </button>
      </header>

      {/* 로고~안내 문구를 세로 중앙에 둔다. 위쪽(헤더 68px + 로고 위 여백 72px)과
          같은 140px를 아래에도 확보해 화면 전체 기준으로 대칭을 맞추고,
          화면이 낮아도 안내 문구가 바닥에 붙지 않게 한다. */}
      <main className="flex flex-1 flex-col justify-center px-4 pb-35">
        <h1 className="sr-only">로그인</h1>

        {/* 로고를 누르면 홈으로 이동한다(헤더와 동일 패턴). */}
        <Link
          href="/"
          aria-label="쇼모아 홈"
          className="mt-18 block w-fit self-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* SVG 로고는 최적화 대상이 아니므로 unoptimized로 그대로 서빙한다. */}
          <Image
            src="/logo.svg"
            alt="쇼모아"
            width={244}
            height={89}
            priority
            unoptimized
          />
        </Link>

        <form
          onSubmit={onSubmit}
          className="mt-18 flex flex-col"
          autoComplete="off"
          noValidate
        >
          <TextField
            label="이메일"
            type="email"
            inputMode="email"
            // 이전에 입력한 이메일이 자동완성으로 뜨는 브라우저 기본 동작을 막는다.
            autoComplete="off"
            enterKeyHint="next"
            placeholder="이메일을 작성해 주세요"
            {...emailReg}
            onChange={(e) => {
              emailReg.onChange(e);
              if (emailInvalid) setEmailInvalid(false);
            }}
            onBlur={handleEmailBlur}
            aria-invalid={emailInvalid || undefined}
            aria-describedby={emailInvalid && toast ? TOAST_ID : undefined}
          />
          <div className="mt-2.5">
            <PasswordField
              label="비밀번호"
              autoComplete="current-password"
              enterKeyHint="done"
              placeholder="비밀번호를 작성해 주세요"
              {...register("password")}
            />
          </div>
          {/* 로그인 버튼: 두 필드가 유효할 때만 활성화. 텍스트는 #f6f6f6(foreground). */}
          <CtaButton
            type="submit"
            className={cn(
              "mt-5 h-[46px] text-foreground",
              isValid ? "hover:cursor-pointer" : "cursor-not-allowed",
            )}
            disabled={!isValid}
            isLoading={isSubmitting}
          >
            로그인
          </CtaButton>
        </form>

        {/* 소셜 로그인 버튼(컴포넌트 분리). 시작 라우트로 이동만 하고,
            이후 흐름(코드 교환·토큰 저장)은 /oauth/callback이 서버에서 처리한다. */}
        <InAppBrowserNotice
          className="mt-2.5"
          next={next}
          onCopy={(ok) => setToast(ok ? COPIED_MESSAGE : COPY_ERROR_MESSAGE)}
        />
        <GoogleLoginButton
          className="mt-2.5"
          onClick={() => startSocialLogin("google")}
        />
        <KakaoLoginButton
          className="mt-2.5"
          onClick={() => startSocialLogin("kakao")}
        />

        {/* 링크: 12px, 위아래 30px 여백. */}
        <nav
          className="mt-7.5 flex items-center justify-center"
          aria-label="계정"
        >
          <Link
            href="/password/find"
            className="flex items-center px-3 py-1 text-body3 font-medium text-primary/60 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            비밀번호 찾기
          </Link>
          <Link
            href="/signup"
            className="flex items-center px-3 py-1 text-body3 font-medium text-primary/60 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            회원가입 하기
          </Link>
        </nav>

        <p className="mt-7.5 text-center text-body3 font-medium break-keep text-hint">
          로그인 시 쇼모아의 개인정보 처리방침과
          <br />
          위치정보 서비스 이용약관에 동의한 것으로 간주 합니다
        </p>
      </main>
    </div>
  );
}
