import {useState} from "react";
import {View,Text,StyleSheet,Pressable,Linking,Platform} from "react-native";
import {BellRing,Check} from "lucide-react-native";
import {AppCard} from "../../shared/ui/AppCard";
import {AppButton} from "../../shared/ui/AppButton";
import {AppErrorNotice} from "../../shared/ui/AppErrorNotice";
import {ApiError} from "../../shared/api";
import {useAppTheme,spacing,radius,typeScale} from "../../shared/config/theme";
import {strings} from "../../shared/config/strings";
import {useCurrentPushDevice} from "./useCurrentPushDevice";
import type {NotificationPreference} from "../../shared/api/types";

const choices:readonly {value:NotificationPreference;label:string}[]=[
 {value:"sound",label:"إشعار مع صوت"},{value:"vibration",label:"اهتزاز فقط"},
 {value:"sound_and_vibration",label:"صوت واهتزاز"},{value:"disabled",label:"إيقاف التنبيهات"},
];
export function NotificationPanel({employeeId}:{employeeId:string|null}){
 const {colors,quietBorder,typography}=useAppTheme();
 const state=useCurrentPushDevice(employeeId);
 const [settingsError,setSettingsError]=useState(false);
 const {device,permission,busy,loading,preference,error}=state;
 const denied=permission&&!permission.granted&&!permission.canAskAgain;
 const active=!!device&&!!permission?.granted&&device.notificationPreference!=="disabled";
 const pending=busy||preference.isPending||state.remove.isPending;
 const setupMessage=error instanceof ApiError?({
  PUSH_FIREBASE_MISSING:"نسخة Android غير مهيّأة بخدمة Firebase. اطلب نسخة تطبيق محدثة من الإدارة.",
  PUSH_NATIVE_TOKEN_FAILED:"تعذر الحصول على رمز الإشعارات من نظام الجهاز. تحقق من خدمات Google Play والاتصال.",
  EXPO_PUSH_TOKEN_FAILED:"تعذر تسجيل رمز الجهاز لدى Expo. تحقق من الاتصال وإعدادات Expo.",
  PUSH_PROJECT_MISSING:"معرّف مشروع Expo غير مضبوط في هذه النسخة.",
  PUSH_CHANNEL_FAILED:"تعذر تجهيز قنوات الإشعارات على الجهاز.",
 } as Record<string,string>)[error.code]:undefined;
 if(Platform.OS==="web")return null;
 return <AppCard style={{borderColor:quietBorder}}>
  <View style={styles.row}>
   <BellRing size={20} color={colors.muted}/>
   <Text style={[styles.heading,{color:colors.text,...typography.semibold}]}>إشعارات الجهاز</Text>
   <Text style={[styles.status,{color:active?colors.success:colors.muted,...typography.medium}]}>{loading?"جارٍ التحقق":active?"مفعّلة":"غير مفعّلة"}</Text>
  </View>
  <Text style={[styles.copy,{color:colors.muted,...typography.regular}]}>{denied?strings.notificationPermissionDenied:device?.notificationPreference==="disabled"?"التنبيهات متوقفة، وتبقى الاستدعاءات في السجل.":active?"هذا الجهاز مسجّل لاستقبال الاستدعاءات.":strings.notificationDescription}</Text>
  {!loading&&(!device||!permission?.granted)&&<AppButton title={denied?"فتح إعدادات الجهاز":"تفعيل الإشعارات"} loading={busy} disabled={pending||!employeeId} onPress={()=>{if(denied){setSettingsError(false);void Linking.openSettings().catch(()=>setSettingsError(true));}else void state.activate();}}/>}
  {device&&<View style={{gap:spacing.sm}}>
   <Text style={[styles.copy,{color:colors.text,...typography.semibold}]}>طريقة التنبيه</Text>
   {choices.map(choice=>{
    const selected=device.notificationPreference===choice.value;
    return <Pressable key={choice.value} accessibilityRole="radio" accessibilityState={{checked:selected,disabled:pending}} disabled={pending} onPress={()=>{if(!selected)preference.mutate({id:device.id,value:choice.value});}} style={[styles.option,{borderColor:selected?colors.primary:quietBorder,backgroundColor:selected?colors.surfaceAlt:colors.surface}]}>
     <Text style={[styles.heading,{color:selected?colors.primary:colors.text,...typography.medium}]}>{choice.label}</Text>
     {selected&&<Check size={17} color={colors.primary}/>}
    </Pressable>;
   })}
  </View>}
  {setupMessage?<Text accessibilityRole="alert" style={[styles.copy,{color:colors.danger,...typography.regular}]}>{setupMessage}</Text>:<AppErrorNotice error={error} context="devices"/>}
  <AppErrorNotice error={preference.error} context="devices"/>
  {device&&<AppButton title="إلغاء ربط الجهاز" variant="outline" disabled={pending} loading={state.remove.isPending} onPress={()=>state.remove.mutate(device.id)}/>}
  <AppErrorNotice error={state.remove.error} context="devices"/>
  {settingsError&&<Text accessibilityRole="alert" style={[styles.copy,{color:colors.danger,...typography.regular}]}>{strings.settingsOpenError}</Text>}
  <AppButton title="إعدادات الجهاز" variant="outline" onPress={()=>{setSettingsError(false);void Linking.openSettings().catch(()=>setSettingsError(true));}}/>
  <Text style={[styles.copy,{color:colors.muted,...typography.regular}]}>الصوت والاهتزاز حسب دعم وإعدادات النظام. الاستدعاءات تصل أثناء الدوام.</Text>
 </AppCard>;
}
const styles=StyleSheet.create({
 row:{direction:"ltr",flexDirection:"row-reverse",alignItems:"center",gap:spacing.sm},
 heading:{flex:1,minWidth:0,fontSize:typeScale.body,textAlign:"right"},
 status:{fontSize:typeScale.caption},
 copy:{fontSize:typeScale.meta,textAlign:"right",lineHeight:21},
 option:{direction:"ltr",flexDirection:"row-reverse",alignItems:"center",minHeight:44,padding:spacing.sm,gap:spacing.sm,borderWidth:1,borderRadius:radius.sm},
});
