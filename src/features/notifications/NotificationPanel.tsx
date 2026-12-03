import { useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform, StyleSheet, Text, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { AppButton } from "../../shared/ui/AppButton";
import { AppCard } from "../../shared/ui/AppCard";
import { ApiError, describeApiError } from "../../shared/api";
import { spacing, radius, typeScale, useAppTheme } from "../../shared/config/theme";
import { strings } from "../../shared/config/strings";
import { Notifications, registerNativeNotifications } from "./runtime";
import { usePushDevices } from "./usePushDevices";

const registrationKey = (id:string) => "employee-push-device-" + id;
export function NotificationPanel({ employeeId }: { employeeId: string | null }) {
  const { colors, typography, quietBorder } = useAppTheme();
  const { devices, remove, refresh } = usePushDevices(employeeId);
  const [deviceId,setDeviceId]=useState<string|null>(null);
  const [permission,setPermission]=useState<"checking"|"allowed"|"denied"|"prompt">("checking");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const current=useRef(employeeId);
  const locked=useRef(false);
  useEffect(()=>{
    current.current=employeeId;
    setDeviceId(null);setError("");setPermission("checking");
    let active=true;
    if(!employeeId||Platform.OS==="web")return;
    const check=async()=>{
      try{
        const [stored,settings]=await Promise.all([SecureStore.getItemAsync(registrationKey(employeeId)),Notifications.getPermissionsAsync()]);
        if(!active)return;
        setDeviceId(stored);
        setPermission(settings.granted?"allowed":settings.canAskAgain?"prompt":"denied");
      }catch{if(active)setError("تعذر قراءة حالة الإشعارات.");}
    };
    void check();
    const resume=AppState.addEventListener("change",state=>{if(state==="active")void check();});
    return()=>{active=false;resume.remove();current.current=null;};
  },[employeeId]);
  const registered=permission==="allowed"&&!!deviceId&&devices.data?.some(device=>device.id===deviceId&&device.isActive&&device.notificationPreference!=="disabled");
  async function toggle(){
    if(!employeeId||locked.current)return;
    locked.current=true;setBusy(true);setError("");
    const stillCurrent=()=>current.current===employeeId;
    try{
      if(registered&&deviceId){
        await remove.mutateAsync(deviceId);
        if(!stillCurrent())return;
        await SecureStore.deleteItemAsync(registrationKey(employeeId));
        setDeviceId(null);
      }else{
        const result=await registerNativeNotifications(stillCurrent);
        if(!stillCurrent())return;
        if(result.status==="permission-denied"){setPermission("denied");return;}
        if(result.status==="missing-project"){setError(strings.notificationMissingProject);return;}
        if(result.status==="registered"){
          await SecureStore.setItemAsync(registrationKey(employeeId),result.deviceId);
          if(!stillCurrent())return;
          setDeviceId(result.deviceId);setPermission("allowed");await refresh();
        }
      }
    }catch(cause){if(stillCurrent())setError(cause instanceof ApiError?describeApiError(cause):"تعذر حفظ إعدادات الإشعارات. حاول مجدداً.");}
    finally{locked.current=false;setBusy(false);}
  }
  async function openSettings(){try{await Linking.openSettings();}catch{setError(strings.settingsOpenError);}}
  const checking=permission==="checking"||devices.isPending;
  return <AppCard style={{borderColor:quietBorder,borderRadius:radius.sm,gap:spacing.md}}>
    <View style={styles.heading}>
      <Text style={[styles.label,{color:registered?colors.success:colors.muted,...typography.semibold}]}>{registered?"مفعّلة":checking?"جارٍ التحقق":"غير مفعّلة"}</Text>
      <Text accessibilityRole="header" style={[styles.title,{color:colors.text,...typography.semibold}]}>إشعارات الجهاز</Text>
    </View>
    <Text style={[styles.label,{color:colors.muted,...typography.regular}]}>{registered?"تم تسجيل هذا الجهاز لدى المطعم.":permission==="denied"?strings.notificationPermissionDenied:strings.notificationDescription}</Text>
    {devices.isError&&<Text accessibilityRole="alert" style={[styles.label,{color:colors.danger,...typography.regular}]}>{describeApiError(devices.error)}</Text>}
    {!!error&&<Text accessibilityRole="alert" style={[styles.label,{color:colors.danger,...typography.regular}]}>{error}</Text>}
    <AppButton title={permission==="denied"?"فتح إعدادات الجهاز":registered?"إيقاف الإشعارات":"تفعيل الإشعارات"} variant="secondary" loading={busy} disabled={checking||!employeeId||Platform.OS==="web"} onPress={()=>void(permission==="denied"?openSettings():toggle())}/>
    {registered&&<AppButton title="إعدادات الصوت والاهتزاز" variant="outline" onPress={()=>void openSettings()}/>}
    <Text style={[styles.label,{color:colors.muted,...typography.regular}]}>الصوت والاهتزاز حسب إعدادات الجهاز.</Text>
  </AppCard>;
}
const styles=StyleSheet.create({
  heading:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:spacing.sm},
  title:{fontSize:typeScale.cardTitle,textAlign:"right",flexShrink:1},
  label:{fontSize:typeScale.body,textAlign:"right"},
});
