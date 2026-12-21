/**
 * API 실패를 하나의 타입으로 정규화한다.
 *
 * message는 백엔드가 보낸 원문(한국어)이다. 로깅·분기용이며 화면에
 * 그대로 노출하지 않는다. 사용자에게 보여줄 문구는 docs/spec에서 가져온다.
 */
export class ApiError extends Error {
  readonly status: number;
  /**
   * problem+json의 type URI(예: ".../errors/wishlist-not-found").
   * 같은 상태 코드가 여러 뜻을 가질 때 구분하는 기계용 값이다. 한국어 detail로
   * 분기하면 문구가 바뀌는 순간 깨지므로 분기는 이 값으로 한다.
   */
  readonly type: string | null;
  /**
   * 백엔드가 센 실패 횟수(problem+json 확장 필드 attemptCount). 탈퇴 비밀번호
   * 불일치처럼 횟수를 세는 실패에만 있고, 나머지는 null이다.
   */
  readonly attemptCount: number | null;

  constructor(
    status: number,
    message: string,
    type: string | null = null,
    attemptCount: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.type = type;
    this.attemptCount = attemptCount;
  }
}

/** type URI의 마지막 조각이 주어진 이름과 같은지 본다(예: "wishlist-not-found"). */
export function hasErrorType(error: unknown, name: string): boolean {
  return isApiError(error) && error.type?.split("/").pop() === name;
}

/** ApiError 여부를 좁힌다. instanceof는 번들 경계를 넘으면 불안정하므로 name으로 본다. */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && error.name === "ApiError";
}

/**
 * 실패 응답에서 메시지를 뽑는다.
 *
 * 백엔드는 상태 코드와 무관하게 모든 실패를 RFC 7807 problem+json으로 돌려준다.
 * Spring Security 진입점(401)도 ControllerAdvice(400·429·500)와 같은 형식이라
 * 분기할 필요가 없다.
 *
 *   Content-Type: application/problem+json;charset=UTF-8
 *   { "type": ..., "title": ..., "status": 401, "detail": "인증이 필요합니다.", "instance": ... }
 *
 * 문구는 detail에 들어 있다. 서브타입이 problem+json이고 charset까지 붙어서
 * "application/json" 포함 여부로는 걸러지지 않으므로 "json"으로 본다.
 */
export async function toApiError(response: Response): Promise<ApiError> {
  const fallback = response.statusText || `HTTP ${response.status}`;

  let body: string;
  try {
    body = await response.text();
  } catch {
    return new ApiError(response.status, fallback);
  }

  if (!body) return new ApiError(response.status, fallback);

  if (response.headers.get("content-type")?.includes("json")) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (typeof parsed === "object" && parsed !== null) {
        const type =
          "type" in parsed && typeof parsed.type === "string"
            ? parsed.type
            : null;
        const attemptCount =
          "attemptCount" in parsed && typeof parsed.attemptCount === "number"
            ? parsed.attemptCount
            : null;

        if ("detail" in parsed && typeof parsed.detail === "string") {
          return new ApiError(
            response.status,
            parsed.detail,
            type,
            attemptCount,
          );
        }
        // problem+json이 아닌 응답이 섞여 들어올 때를 위한 대비.
        if ("message" in parsed && typeof parsed.message === "string") {
          return new ApiError(
            response.status,
            parsed.message,
            type,
            attemptCount,
          );
        }
      }
    } catch {
      // JSON 파싱 실패 시 본문 원문을 그대로 쓴다.
    }
  }

  return new ApiError(response.status, body);
}

/**
 * 성공 응답의 본문을 파싱한다. 204와 빈 본문은 undefined로 돌려준다
 * (로그아웃·찜 추가/삭제처럼 본문이 없는 응답).
 */
export async function parseJsonBody<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  const body = await response.text();
  if (!body) return undefined as T;

  return JSON.parse(body) as T;
}
