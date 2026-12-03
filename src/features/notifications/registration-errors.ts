/** Classify native configuration failures without exposing tokens or raw native errors. */
export function classifyPushTokenFailure(cause:unknown):"PUSH_FIREBASE_MISSING"|"PUSH_NATIVE_TOKEN_FAILED" {
 const message=cause instanceof Error?cause.message:typeof cause==="string"?cause:"";
 return /FirebaseApp.*not initialized|default FirebaseApp|google-services\.json|Firebase.*not configured/i.test(message)?"PUSH_FIREBASE_MISSING":"PUSH_NATIVE_TOKEN_FAILED";
}
