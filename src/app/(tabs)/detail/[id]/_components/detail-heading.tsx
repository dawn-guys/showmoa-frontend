import { ShareLinearIcon } from "@solar-icons/react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { PerformancePreview } from "@/shared/lib/performance-detail";
import { formatPerformanceStateCaption } from "@/app/(tabs)/detail/[id]/_lib/detail-format";

interface DetailHeadingProps {
  performance: PerformancePreview;
  onShare: () => void;
}

// 태그 배경 #313131은 대응 토큰이 없어 임시 하드코딩.
const tagClassName =
  "rounded-[20px] bg-[#313131] px-2 py-0.5 text-body3 font-medium text-foreground";

/**
 * 디테일 상단의 제목·공유·공연장·태그. 상세 응답 전에는 누른 카드가 가진 값으로
 * 그리고, 카드에 없는 값(undefined)은 그 자리만 스켈레톤으로 둔다.
 */
export function DetailHeading({ performance, onShare }: DetailHeadingProps) {
  const { name, theatreName, genre, state, startDate } = performance;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-body1 font-medium break-keep text-foreground">
          {name}
        </h1>
        {/* 아이콘은 20px지만 히트 영역은 44px(터치 최소치). -m으로 제목 줄과 정렬을 맞춘다. */}
        <button
          type="button"
          onClick={onShare}
          aria-label="공유 링크 복사"
          className="-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-sm text-foreground outline-none hover:cursor-pointer focus-visible:ring-2 focus-visible:ring-ring active:opacity-60"
        >
          <ShareLinearIcon size={20} aria-hidden color="#888888" />
        </button>
      </div>
      {theatreName === undefined ? (
        <Skeleton className="mb-3 h-4.5 w-2/5" aria-hidden />
      ) : (
        <p className="mb-3 text-body3 text-muted-foreground">{theatreName}</p>
      )}
      <ul className="flex flex-wrap gap-2.5">
        {genre === undefined ? (
          <TagSkeleton />
        ) : (
          genre && <li className={tagClassName}>{genre}</li>
        )}
        {state === undefined || startDate === undefined ? (
          <TagSkeleton />
        ) : (
          <li className={tagClassName}>
            {formatPerformanceStateCaption(state, startDate)}
          </li>
        )}
      </ul>
    </div>
  );
}

function TagSkeleton() {
  return (
    <li aria-hidden>
      <Skeleton className="h-5.5 w-16 rounded-full" />
    </li>
  );
}
