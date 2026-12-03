import { useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { AppButton } from "../../shared/ui/AppButton";
import { AppCard } from "../../shared/ui/AppCard";
import { ApiError, describeApiError } from "../../shared/api";
import { spacing, radius, typeScale, useAppTheme } from "../../shared/config/theme";
import { strings } from "../../shared/config/strings";
import { Notifications, previewNotification, registerNativeNotifications } from "./runtime";
import { isAlertMode, type AlertMode } from "./alert-policy";
import { usePushDevices } from "./usePushDevices";

const registrationKey = (id:string) => "employee-push-device-" + id;
const preferenceKey = (id:string) => "employee-push-mode-" + id;
const modes: readonly {value: AlertMode; label: string}[] = [
  {value:"sound", label:"صوت فقط"},
  {value:"vibration", label:"اهتزاز فقط"},
  {value:"sound_and_vibration", label:"صوت واهتزاز"},
];
export function NotificationPanel({ employeeId }: { employeeId: string | null }) {
  const { colors, typography, quietBorder } = useAppTheme();
  const { devices, remove, preference, refresh } = usePushDevices(employeeId);
  const [deviceId,setDeviceId]=useState<string|null>(null);
  const [draft,setDraft]=useState<AlertMode|undefined>();
  const [permission,setPermission]=useState<"checking"|"allowed"|"denied"|"prompt">("checking");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const current=useRef(employeeId);
  const locked=useRef(false);
  useEffect(()=>{
    current.current=employeeId;
    setDeviceId(null);setDraft(undefined);setError("");setPermission("checking");
    let active=true;
    if(!employeeId||Platform.OS==="web")return;
    const check=async()=>{
      try{
        const [stored,settings,savedMode]=await Promise.all([SecureStore.getItemAsync(registrationKey(employeeId)),Notifications.getPermissionsAsync(),SecureStore.getItemAsync(preferenceKey(employeeId))]);
        if(!active)return;
        setDeviceId(stored);
        setDraft(isAlertMode(savedMode) ? savedMode : undefined);
        setPermission(settings.granted?"allowed":settings.canAskAgain?"prompt":"denied");
      }catch{if(active)setError("تعذر قراءة حالة الإشعارات.");}
    };
    void check();
    const resume=AppState.addEventListener("change",state=>{if(state==="active")void check();});
    return()=>{active=false;resume.remove();current.current=null;};
  },[employeeId]);
  const device=devices.data?.find(item=>item.id===deviceId&&item.isActive);
  const registered=permission==="allowed"&&!!device&&device.notificationPreference!=="disabled";
  const selected=isAlertMode(device?.notificationPreference) ? device.notificationPreference : draft??"sound";
  async function selectMode(value:AlertMode){
    if(!employeeId||locked.current||devices.isError)return;
    locked.current=true;setBusy(true);setError("");
    try{
      if(device)await preference.mutateAsync({id:device.id,value});
      if(current.current!==employeeId)return;
      await SecureStore.setItemAsync(preferenceKey(employeeId),value);
      if(current.current===employeeId)setDraft(value);
    }catch(cause){
      if(current.current===employeeId)setError(cause instanceof ApiError?describeApiError(cause):"تعذر حفظ طريقة التنبيه.");
    }finally{locked.current=false;setBusy(false);}
  }
  async function testAlert(){
    if(locked.current)return;
    locked.current=true;setBusy(true);setError("");
    try{
      if(!await previewNotification(selected))setError(strings.notificationPermissionDenied);
    }catch(cause){
      setError(cause instanceof Error&&cause.message==="CHANNEL_SETTINGS_MISMATCH"
        ?"إعدادات قناة التنبيه لا تطابق اختيارك. افتح إعدادات الجهاز واضبط الصوت والاهتزاز."
        :"تعذرت تجربة التنبيه المحلي.");
    }finally{locked.current=false;setBusy(false);}
  }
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
        if(device?.notificationPreference==="disabled"){
          await preference.mutateAsync({id:device.id,value:selected});
          return;
        }
        const result=await registerNativeNotifications(stillCurrent,draft);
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
    {Platform.OS!=="web"&&<>
      <Text style={[styles.title,{color:colors.text,...typography.semibold}]}>طريقة التنبيه</Text>
      {modes.map(mode=><Pressable key={mode.value} accessibilityRole="radio"
        accessibilityState={{checked:selected===mode.value,disabled:busy||checking||devices.isError}}
        disabled={busy||checking||devices.isError||!employeeId}
        onPress={()=>void selectMode(mode.value)}
        style={[styles.mode,{borderColor:selected===mode.value?colors.primary:quietBorder}]}>
        <Text style={[styles.label,{color:selected===mode.value?colors.primary:colors.text,...typography.semibold}]}>{mode.label}</Text>
        <View style={[styles.radio,{borderColor:selected===mode.value?colors.primary:quietBorder,backgroundColor:selected===mode.value?colors.primary:"transparent"}]}/>
      </Pressable>)}
      {!registered&&<Text style={[styles.label,{color:colors.muted,...typography.regular}]}>يمكنك اختيار الطريقة وتجربتها محلياً قبل تسجيل الجهاز.</Text>}
      <AppButton title="تجربة التنبيه" variant="outline" disabled={checking||busy||!employeeId} onPress={()=>void testAlert()}/>
      <AppButton title="إعدادات إشعارات الجهاز" variant="outline" disabled={busy} onPress={()=>void openSettings()}/>
    </>}
    <Text style={[styles.label,{color:colors.muted,...typography.regular}]}>{Platform.OS==="ios"?"يتحكم iOS بالصوت والاهتزاز في الخلفية؛ لا يمكن ضمان الاهتزاز فقط.":"الصوت والاهتزاز حسب إعدادات قنوات التنبيه في الجهاز."}</Text>
  </AppCard>;
}
const styles=StyleSheet.create({
  heading:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:spacing.sm},
  title:{fontSize:typeScale.cardTitle,textAlign:"right",flexShrink:1},
  label:{fontSize:typeScale.body,textAlign:"right"},
  mode:{minHeight:44,borderWidth:1,borderRadius:radius.sm,padding:spacing.sm,flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",gap:spacing.sm},
  radio:{width:16,height:16,borderWidth:1,borderRadius:8},
});
