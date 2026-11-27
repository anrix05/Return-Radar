import { describe, it, expect } from "vitest";
import { parseInrToPaise, paiseToInrInput } from "@/lib/money";

describe("parseInrToPaise", () => {
  it("converts decimals without floating-point drift", () => {
    expect(parseInrToPaise("499.99")).toBe(49999);
    expect(parseInrToPaise("19.99")).toBe(1999);
    expect(parseInrToPaise("0.01")).toBe(1);
    expect(parseInrToPaise("1,299.5")).toBe(129950);
    expect(parseInrToPaise("24990")).toBe(2499000);
    expect(parseInrToPaise("0")).toBe(0);
  });

  it("returns null for empty inputs", () => {
    expect(parseInrToPaise("")).toBeNull();
    expect(parseInrToPaise("   ")).toBeNull();
    expect(parseInrToPaise(null)).toBeNull();
    expect(parseInrToPaise(undefined)).toBeNull();
  });

  it("rejects negative or invalid formats", () => {
    expect(() => parseInrToPaise("-10")).toThrow();
    expect(() => parseInrToPaise("12.345")).toThrow();
    expect(() => parseInrToPaise("abc")).toThrow();
  });

  it("formats paise back to clean decimal input", () => {
    expect(paiseToInrInput(49999)).toBe("499.99");
    expect(paiseToInrInput(2499000)).toBe("24990");
    expect(paiseToInrInput(null)).toBe("");
  });
});

