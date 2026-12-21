import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { addMonths, parseISO } from "date-fns";
import { holidaysOptions } from "@/shared/hooks/useHolidayDates";
import { buildMonthMatrix, toMonthParam } from "../_lib/calendar";
import { calendarMonthOptions } from "../_lib/calendar-query";

/**
 * 보고 있는 달의 이전·다음 달을 미리 받아, 달을 옮길 때 로딩 화면이 나오지
 * 않게 한다. 주간 뷰에서 옆 달의 요일을 누를 때도 쓰인다.
 *
 * 달력은 공휴일까지 받아야 그려지므로, 1월처럼 화면에 다른 해가 섞이는 달은
 * 그 해의 공휴일도 함께 받는다.
 *
 * @param month 보고 있는 달(yyyy-MM)
 * @param enabled 보고 있는 달을 다 받은 뒤에 true로 넘겨 그 요청과 겹치지 않게 한다.
 */
export function usePrefetchAdjacentMonths(month: string, enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    const current = parseISO(`${month}-01`);
    for (const offset of [-1, 1]) {
      const target = addMonths(current, offset);
      void queryClient.prefetchQuery(
        calendarMonthOptions(toMonthParam(target)),
      );

      const days = buildMonthMatrix(
        target.getFullYear(),
        target.getMonth(),
      ).flat();
      const years = new Set(
        [days[0], days[days.length - 1]].map((day) => day.getFullYear()),
      );
      for (const year of years) {
        void queryClient.prefetchQuery(holidaysOptions(year));
      }
    }
  }, [queryClient, month, enabled]);
}
