"use client";

import { Suspense } from "react";
import { HamburgerMenuLinearIcon } from "@solar-icons/react";
import { GenreFilterSheet } from "@/shared/components/genre-filter-sheet";
import type { GenreFilterOption } from "@/shared/constants/genre";
import { useOverlayFlag } from "@/shared/hooks/useOverlayFlag";

interface WishlistGenreFilterProps {
  /** 시트에서 고른 장르를 목록에 적용한다. */
  onApply: (genre: GenreFilterOption) => void;
}

/**
 * 찜 목록의 장르 필터 버튼과 바텀 시트. 열림 상태를 URL에서 읽는 부분만 경계로
 * 감싸, 제목·검색창·스켈레톤은 정적 HTML에 남긴다.
 */
export function WishlistGenreFilter({ onApply }: WishlistGenreFilterProps) {
  return (
    <Suspense fallback={<FilterButton />}>
      <FilterWithSheet onApply={onApply} />
    </Suspense>
  );
}

function FilterWithSheet({ onApply }: WishlistGenreFilterProps) {
  // 바텀 시트 열림 상태(공통 훅으로 히스토리 미누적).
  const [open, setOpen] = useOverlayFlag("filter");

  return (
    <>
      <FilterButton onClick={() => setOpen(true)} />
      <GenreFilterSheet open={open} onOpenChange={setOpen} onApply={onApply} />
    </>
  );
}

function FilterButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label="장르 필터 열기"
      aria-haspopup="dialog"
      onClick={onClick}
      className="ml-auto flex size-11 items-center justify-center rounded-full text-foreground outline-none hover:cursor-pointer focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
    >
      <HamburgerMenuLinearIcon size={30} />
    </button>
  );
}
