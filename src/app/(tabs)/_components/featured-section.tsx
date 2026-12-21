"use client";

import { PerformanceLink } from "@/shared/components/performance-link";
import { Badge } from "@/shared/components/ui/badge";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { toPerformancePreview } from "@/shared/lib/performance-detail";
import { useFeaturedPerformance } from "../_hooks/useFeaturedPerformance";
import { FeaturedPoster } from "./featured-poster";

/**
 * 주목받는 공연 섹션(로그인·비로그인 공용). 공연 1개를 노출하며,
 * 제목과 포스터를 누르면 상세로 이동한다. 로딩 중에는 스켈레톤을 보여준다.
 */
export function FeaturedSection() {
  const { data, isPending } = useFeaturedPerformance();

  if (isPending) {
    return (
      <section aria-label="주목받는 공연" aria-busy className="px-4">
        {/* 정보(제목·위치·장르) + 포스터 순서/간격을 로드 후와 맞춘다 */}
        <div className="flex flex-col gap-[30px]" aria-hidden>
          <div className="flex flex-col gap-2.5">
            <Skeleton className="h-6 w-3/4 rounded-md" />
            <Skeleton className="h-4.5 w-1/2 rounded-md" />
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
          <Skeleton className="aspect-[345/300] w-full rounded-[15px]" />
        </div>
      </section>
    );
  }

  // 요청 실패(스펙에 이 섹션의 에러 문구가 없다) 또는 종료되지 않은 후보가
  // 하나도 없는 경우. 지어낸 문구를 노출하지 않고 섹션을 비운다.
  if (!data) return null;

  const preview = toPerformancePreview(data);

  return (
    <section aria-label="주목받는 공연" className="px-4">
      <div className="flex flex-col gap-[30px]">
        <div className="flex flex-col gap-2.5">
          <PerformanceLink
            performanceId={data.id}
            preview={preview}
            className="w-fit rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h2 className="line-clamp-2 text-body1 font-medium text-foreground">
              {data.name}
            </h2>
          </PerformanceLink>
          <p className="text-body3 font-light text-muted-foreground">
            {data.theatre.name}
          </p>
          {/* genre는 시드 데이터에 null인 공연이 있어 없으면 뱃지를 숨긴다 */}
          {data.genre && (
            <Badge variant="secondary" className="w-fit bg-[#313131]">
              {data.genre}
            </Badge>
          )}
        </div>

        <PerformanceLink
          performanceId={data.id}
          preview={preview}
          className="block rounded-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FeaturedPoster src={data.posterUrl} alt={`${data.name} 포스터`} />
        </PerformanceLink>
      </div>
    </section>
  );
}
