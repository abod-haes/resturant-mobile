import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { employeeApi } from "../../shared/api";
import { employeeKeys } from "../../shared/api/query-keys";
import { CALLS_PAGE_SIZE, uniqueCalls } from "./model";

export function useEmployeeCalls(employeeId: string | undefined) {
  const client = useQueryClient();
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const query = useQuery({
    queryKey: employeeKeys.calls(employeeId),
    enabled: Boolean(employeeId),
    queryFn: ({ signal }) => employeeApi.listCalls({
      cursor: null,
      limit: CALLS_PAGE_SIZE,
    }, signal),
  });
  const calls = useMemo(() => query.data ? uniqueCalls([query.data]).slice(0, CALLS_PAGE_SIZE) : [], [query.data]);
  const refresh = useCallback(async () => {
    if (!employeeId || manualRefreshing) return;
    setManualRefreshing(true);
    try {
      // Reset the assigned-call feed; never re-fetch every old page.
      await client.resetQueries({ queryKey: employeeKeys.calls(employeeId), exact: true });
    } finally {
      setManualRefreshing(false);
    }
  }, [client, employeeId, manualRefreshing]);

  return {
    query,
    calls,
    refreshing: manualRefreshing,
    refresh,
  };
}
