import {describe,it,expect} from "vitest";
import {classifyPushTokenFailure} from "../src/features/notifications/registration-errors";
describe("native push setup diagnostics",()=>{
 it("recognizes missing Firebase initialization",()=>expect(classifyPushTokenFailure(new Error("Default FirebaseApp is not initialized"))).toBe("PUSH_FIREBASE_MISSING"));
 it("does not expose unknown native errors",()=>expect(classifyPushTokenFailure(new Error("private token or network data"))).toBe("PUSH_NATIVE_TOKEN_FAILED"));
});
