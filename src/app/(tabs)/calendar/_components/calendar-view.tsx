"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { format, parseISO, setMonth } from "date-fns";
import { ko } from "date-fns/locale";
import { parseAsString, useQueryState } from "nuqs";
import { useAuth } from "@/shared/hooks/useAuth";
import {
  overlayUrlOptions,
  useOverlayFlag,
} from "@/shared/hooks/useOverlayFlag";
import { GuestGate } from "@/shared/components/guest-gate";
import { AnimatedToast } from "@/shared/components/toast";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  useToggleWishlist,
  WISHLIST_ERROR_MESSAGE,
} from "@/shared/hooks/useToggleWishlist";
import { useHolidayDates } from "@/shared/hooks/useHolidayDates";
import type { CalendarViewMode } from "../_types";
import {
  buildMonthMatrix,
  getPerformancesForDay,
  getWeekDays,
  toMonthParam,
} from "../_lib/calendar";
import { useCalendar } from "../_hooks/useCalendar";
import { usePrefetchAdjacentMonths } from "../_hooks/usePrefetchAdjacentMonths";
import { CalendarTitleBar } from "./calendar-title-bar";
import { WeekdayHeader } from "./weekday-header";
import { MonthGrid } from "./month-grid";
import { WeekView } from "./week-view";
import { CalendarSkeleton } from "./calendar-skeleton";
import { MonthPickerSheet } from "./month-picker-sheet";
import { DayPerformanceSheet } from "./day-performance-sheet";

/** 로그인 캘린더 본문 높이(헤더 80px + 하단 나브 제외, 그리드 내부 스크롤). */
const CONTENT_HEIGHT =
  "h-[calc(100dvh-5rem-var(--spacing-bottom-nav)-env(safe-area-inset-bottom))]";

/** 찜 해제 실패 토스트가 떠 있는 시간(ms). 찜 목록·상세와 같은 길이로 맞춘다. */
const TOAST_DURATION_MS = 2500;

/**
 * 정적 HTML에 들어가는 캘린더 로딩 화면. 빌드 시점의 날짜가 HTML에 굳지 않도록
 * 날짜 문구 자리는 스켈레톤으로 두고 오늘 요일도 강조하지 않는다.
 */
function CalendarFallback() {
  return (
    <div className={`flex flex-col gap-4 px-4 pt-2 pb-4 ${CONTENT_HEIGHT}`}>
      <h1 className="sr-only">공연 캘린더</h1>
      {/* 제목 바(text-h1) 한 줄 높이 */}
      <Skeleton className="h-7 w-44" aria-hidden />
      <WeekdayHeader />
      <CalendarSkeleton />
    </div>
  );
}

/** 로그인 캘린더 본문. 월간/주간 전환, 월 선택, 날짜별 공연 시트를 다룬다. */
function CalendarLoggedIn() {
  // 오늘(마운트 시점 고정). 처음 선택 날짜이자 월간 뷰 오늘 요일 강조의 기준이다.
  const today = useMemo(() => new Date(), []);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  // 기준 날짜(처음엔 오늘, 월간 셀이나 주간 요일을 누르면 그 날짜)와 표시 달.
  // 월 선택 휠 피커는 1~12월만 다루므로 연도는 기준 날짜의 연도를 따른다.
  const [baseDate, setBaseDate] = useState<Date>(today);
  const [month, setMonthIndex] = useState(today.getMonth());
  // 선택 날짜: 기준 날짜의 일자를 표시 달로 옮긴 값. 그 달에 없는 일자(2월 31일 등)는
  // date-fns setMonth가 말일로 보정한다. 기준 일자를 따로 두어 2월(28일)을 거쳐
  // 4월로 가도 31일 기준이 유지된다(4월 30일). 월간과 주간이 이 값 하나를 함께
  // 써서, 보기를 바꿔도 제목·월간 셀 강조·주간에 보일 주가 그대로 이어진다.
  const selectedDate = setMonth(baseDate, month);
  const year = selectedDate.getFullYear();

  // 날짜를 직접 고르면(월간 셀, 주간 요일) 기준 날짜와 표시 달을 함께 옮긴다.
  // 주간에서 옆 달이나 다음 해의 요일을 골라도 월간이 그 달을 보여준다.
  const selectDate = (date: Date) => {
    setBaseDate(date);
    setMonthIndex(date.getMonth());
  };

  // 오버레이 열림 상태는 URL에 저장하되, 히스토리에는 쌓지 않는다(공통 옵션).
  const [pickerOpen, setPickerOpen] = useOverlayFlag("picker");
  // 선택된 날짜(바텀 시트). 값이 문자열이라 훅 대신 공통 옵션을 그대로 쓴다.
  const [dayParam, setDayParam] = useQueryState(
    "day",
    parseAsString.withOptions(overlayUrlOptions),
  );

  // 조회할 달은 선택 날짜가 속한 달이다. 주간 뷰에서 한 주가 두 달에 걸칠 때
  // (예: 9/28~10/4) 선택한 날이 속한 달을 받아야 그 날의 공연이 빠지지 않는다.
  const monthParam = toMonthParam(selectedDate);
  const { data, isLoading, isError } = useCalendar(monthParam);
  usePrefetchAdjacentMonths(monthParam, data !== undefined);

  // 화면에 보이는 날짜의 연도를 모두 넘겨 공휴일을 받는다. 월간 그리드는 앞뒤
  // 달 날짜가 섞여 12월 화면에 다음 해 1월이 보일 수 있다. URL로 열린 날짜
  // 시트의 연도도 함께 넣는다.
  const visibleDays =
    viewMode === "week"
      ? getWeekDays(selectedDate)
      : buildMonthMatrix(year, month).flat();
  const { holidayDates, isLoading: isHolidayLoading } = useHolidayDates([
    visibleDays[0].getFullYear(),
    visibleDays[visibleDays.length - 1].getFullYear(),
    ...(dayParam ? [parseISO(dayParam).getFullYear()] : []),
  ]);

  // 캘린더에는 찜을 추가하는 동선이 없어 공통 훅에서 remove만 꺼내 쓴다.
  const {
    remove: removeWishlist,
    isError: isRemoveError,
    reset: resetRemove,
  } = useToggleWishlist();

  // 실패 토스트는 잠시 후 스스로 사라진다. 뮤테이션 상태를 되돌려 닫는다.
  useEffect(() => {
    if (!isRemoveError) return;
    const timer = setTimeout(resetRemove, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isRemoveError, resetRemove]);

  const performances = data ?? [];

  // 제목은 선택 날짜다(월간·주간 공통).
  // 예: "수요일, 9월 23일". 영어 대신 한글 형식으로 가독성을 높인다.
  const label = format(selectedDate, "EEEE, M월 d일", { locale: ko });

  const handleToggleMode = () => {
    // 선택 날짜는 그대로 두고 보기만 바꾼다.
    setViewMode((mode) => (mode === "month" ? "week" : "month"));
    // 뷰를 바꾸면 열려 있던 날짜 시트는 닫는다.
    setDayParam(null);
  };

  const handleApplyMonth = (nextMonth: number) => {
    // 기준 일자와 연도는 그대로 두고 달만 바꾼다(선택 날짜는 위에서 보정해 계산).
    setMonthIndex(nextMonth);
    setViewMode("month");
  };

  const selectedDay = dayParam ? parseISO(dayParam) : null;
  const selectedDayPerformances = selectedDay
    ? getPerformancesForDay(performances, selectedDay, holidayDates)
    : [];

  return (
    <div className={`flex flex-col gap-4 px-4 pt-2 pb-4 ${CONTENT_HEIGHT}`}>
      <h1 className="sr-only">공연 캘린더</h1>

      <CalendarTitleBar
        label={label}
        onOpenPicker={() => setPickerOpen(true)}
        toggleLabel={viewMode === "month" ? "주간" : "월간"}
        onToggle={handleToggleMode}
      />

      {/* 공휴일은 실패해도 빈 값으로 진행하므로 로딩만 함께 기다린다. */}
      {isLoading || isHolidayLoading ? (
        <>
          <WeekdayHeader today={today} />
          <CalendarSkeleton />
        </>
      ) : isError ? (
        // 조회 실패: 달력 자리에 안내 문구를 둔다(docs/spec/calendar.md 7항).
        <p
          role="alert"
          className="text-4.5 m-auto text-center text-muted-foreground"
        >
          공연 일정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요
        </p>
      ) : viewMode === "month" ? (
        <>
          <WeekdayHeader today={today} />
          <MonthGrid
            year={year}
            month={month}
            selectedDate={selectedDate}
            performances={performances}
            holidayDates={holidayDates}
            onSelectDay={(date) => {
              selectDate(date);
              setDayParam(format(date, "yyyy-MM-dd"));
            }}
          />
        </>
      ) : (
        <WeekView
          selectedDate={selectedDate}
          onSelectDate={selectDate}
          performances={performances}
          holidayDates={holidayDates}
          onRemove={removeWishlist}
        />
      )}

      <MonthPickerSheet
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialMonth={month}
        onApply={handleApplyMonth}
      />
      <DayPerformanceSheet
        open={selectedDay !== null}
        onOpenChange={(open) => {
          if (!open) setDayParam(null);
        }}
        date={selectedDay}
        performances={selectedDayPerformances}
        onRemove={removeWishlist}
      />

      {/* 찜 해제 실패 토스트 */}
      <AnimatedToast
        open={isRemoveError}
        message={WISHLIST_ERROR_MESSAGE}
        variant="error"
      />
    </div>
  );
}

/**
 * 캘린더 페이지 본문. 로그인 여부(useAuth)에 따라 로그인 유도 화면과 캘린더를
 * 분기한다. 세션 확인 중에는 캘린더의 스켈레톤이 로딩 UI를 대신한다.
 */
export function CalendarView() {
  const { isLoggedIn, isLoading } = useAuth();

  if (!isLoading && !isLoggedIn) {
    return (
      <div className="flex min-h-[calc(100dvh-5rem-var(--spacing-bottom-nav))] flex-col items-center justify-center">
        <GuestGate srHeading="공연 캘린더" />
      </div>
    );
  }

  return (
    <Suspense fallback={<CalendarFallback />}>
      <CalendarLoggedIn />
    </Suspense>
  );
}
