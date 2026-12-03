import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { employeeApi } from "../../shared/api";
import { employeeKeys } from "../../shared/api/query-keys";
import type { NotificationPreference } from "../../shared/api/types";

export function usePushDevices(employeeId: string | null) {
  const client = useQueryClient();
  const queryKey = employeeKeys.devices(employeeId ?? undefined);
  const devices = useQuery({
    queryKey,
    queryFn: () => employeeApi.listDevices(),
    enabled: Boolean(employeeId),
  });
  const remove = useMutation({
    mutationFn: (deviceId: string) => employeeApi.unregisterDevice(deviceId),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  const preference = useMutation({
    mutationFn: ({id,value}: {id:string;value:NotificationPreference}) => employeeApi.updateDevicePreference(id,value),
    onSuccess: data => { client.setQueryData<Awaited<ReturnType<typeof employeeApi.listDevices>>>(queryKey, previous => previous?.map(device => device.id === data.id ? {...device, notificationPreference:data.notificationPreference} : device)); return client.invalidateQueries({queryKey}); },
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  return { devices, remove, preference, refresh };
}
