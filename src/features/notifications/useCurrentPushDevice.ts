import {useEffect,useRef,useState} from "react";
import {Platform,AppState} from "react-native";
import * as SecureStore from "expo-secure-store";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {z} from "zod";
import {ApiError} from "../../shared/api";
import type {PushDevice} from "../../shared/api/types";
import {employeeKeys} from "../../shared/api/query-keys";
import {Notifications,prepareNotifications} from "./runtime";
import {usePushDevices} from "./usePushDevices";

const bindingKey="restaurant.employee.push-device.v1";
const bindingSchema=z.object({employeeId:z.string(),deviceId:z.string().uuid()});
export function useCurrentPushDevice(employeeId:string|null){
 const cache=useQueryClient();
 const {devices,preference,remove,refresh}=usePushDevices(employeeId);
 const key=["native-push-binding",employeeId] as const;
 const current=useRef(false);
 const lock=useRef(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<unknown>(null);
 const local=useQuery({queryKey:key,enabled:!!employeeId&&Platform.OS!=="web",queryFn:async()=>{
  const permission=await Notifications.getPermissionsAsync();
  const raw=await SecureStore.getItemAsync(bindingKey);
  let deviceId:string|null=null;
  if(raw){try{const parsed=bindingSchema.safeParse(JSON.parse(raw));if(parsed.success&&parsed.data.employeeId===employeeId)deviceId=parsed.data.deviceId;}catch{/* obsolete binding must be re-registered */}}
  return {permission,deviceId};
 },refetchOnWindowFocus:"always",refetchOnReconnect:"always"});
 useEffect(()=>{
  current.current=true;
  const app=AppState.addEventListener("change",state=>{if(state==="active")void cache.invalidateQueries({queryKey:["native-push-binding",employeeId]});});
  return()=>{current.current=false;app.remove();};
 },[employeeId,cache]);
 const device=devices.data?.find(item=>item.id===local.data?.deviceId&&item.isActive);
 async function activate(){
  if(!employeeId||lock.current)return;
  lock.current=true;setBusy(true);setError(null);
  try{
   const result=await prepareNotifications(employeeId,()=>current.current);
   if(!current.current)return;
   if(result.status==="missing-project")throw new ApiError("PUSH_PROJECT_MISSING",0,"Missing EAS project");
   if(result.status==="permission-denied"){await local.refetch();return;}
   await SecureStore.setItemAsync(bindingKey,JSON.stringify({employeeId,deviceId:result.device.id}));
   if(!current.current)return;
   cache.setQueryData<PushDevice[]>(employeeKeys.devices(employeeId),previous=>[result.device,...(previous??[]).filter(item=>item.id!==result.device.id)]);
   await Promise.all([local.refetch(),refresh()]);
  }catch(cause){if(current.current)setError(cause instanceof ApiError?cause:new ApiError("PUSH_SETUP_FAILED",0,"Setup failed"));}
  finally{lock.current=false;if(current.current)setBusy(false);}
 }
 return {device,permission:local.data?.permission,loading:local.isPending||devices.isPending,busy,error: error??local.error??devices.error,preference,remove,activate};
}
