import { describe, expect, it } from "vitest";
import { parseAppearance, resolveDarkAppearance } from "../src/shared/config/appearance";

describe("employee appearance preference", () => {
  it("falls back to the system for missing or invalid values", () => {
    expect(parseAppearance(null)).toBe("system");
    expect(parseAppearance("invalid")).toBe("system");
    expect(resolveDarkAppearance("system", true)).toBe(true);
    expect(resolveDarkAppearance("system", false)).toBe(false);
  });
  it("honors an explicit choice independent of the system", () => {
    expect(parseAppearance("light")).toBe("light");
    expect(parseAppearance("dark")).toBe("dark");
    expect(resolveDarkAppearance("light", true)).toBe(false);
    expect(resolveDarkAppearance("dark", false)).toBe(true);
  });
});
