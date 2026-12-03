import { describe, expect, it } from "vitest";
import { callChannel, foregroundBehavior, isAlertMode } from "../src/features/notifications/alert-policy";
describe("native notification modes", () => {
  it("matches the existing backend channel identifiers", () => {
    for (const type of ["waiter","hookah"]) {
      expect(callChannel(type,"sound")).toBe(type+"_calls");
      expect(callChannel(type,"vibration")).toBe(type+"_calls_vibration");
      expect(callChannel(type,"sound_and_vibration")).toBe(type+"_calls_sound_and_vibration");
    }
    expect(callChannel("unknown","vibration")).toBeUndefined();
  });
  it("allows a silent Android channel to vibrate without suppressing the OS alert", () => {
    expect(foregroundBehavior("vibration",true)).toMatchObject({shouldPlaySound:true,shouldShowBanner:true});
    expect(foregroundBehavior("vibration",false).shouldPlaySound).toBe(false);
  });
  it("suppresses disabled alerts, and keeps sound modes visible", () => {
    expect(foregroundBehavior("disabled",true)).toEqual({shouldPlaySound:false,shouldSetBadge:false,shouldShowBanner:false,shouldShowList:false});
    expect(foregroundBehavior("sound").shouldPlaySound).toBe(true);
    expect(foregroundBehavior("sound_and_vibration").shouldPlaySound).toBe(true);
    expect(isAlertMode("disabled")).toBe(false);
    expect(isAlertMode("vibration")).toBe(true);
  });
});
