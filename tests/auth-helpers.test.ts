import { describe, expect, it } from "vitest";
import { getSafeNextPath, mapAuthError } from "@/lib/auth-helpers";

describe("getSafeNextPath", () => {
  it("allows valid relative paths starting with a single slash", () => {
    expect(getSafeNextPath("/home")).toBe("/home");
    expect(getSafeNextPath("/purchases/new")).toBe("/purchases/new");
    expect(getSafeNextPath("/purchases/123?tab=docs#top")).toBe(
      "/purchases/123?tab=docs#top"
    );
  });

  it("rejects protocol-relative URLs, full URLs, backslashes, and non-slash paths", () => {
    expect(getSafeNextPath(undefined)).toBe("/home");
    expect(getSafeNextPath(null)).toBe("/home");
    expect(getSafeNextPath("")).toBe("/home");
    expect(getSafeNextPath("//evil.com")).toBe("/home");
    expect(getSafeNextPath("https://evil.com/home")).toBe("/home");
    expect(getSafeNextPath("http://localhost:3000/home")).toBe("/home");
    expect(getSafeNextPath("javascript:alert(1)")).toBe("/home");
    expect(getSafeNextPath("/\\evil.com")).toBe("/home");
    expect(getSafeNextPath("purchases/new")).toBe("/home");
  });
});

describe("mapAuthError", () => {
  it("returns generic wrong-credentials message for invalid login or unknown user", () => {
    expect(mapAuthError({ message: "Invalid login credentials" })).toEqual({
      message: "That email or password doesn't look right. Try again.",
      isUnconfirmedEmail: false,
    });
    expect(mapAuthError({ message: "User not found" })).toEqual({
      message: "That email or password doesn't look right. Try again.",
      isUnconfirmedEmail: false,
    });
  });

  it("maps rate-limit errors by status or message", () => {
    expect(mapAuthError({ status: 429, message: "Too many requests" })).toEqual({
      message: "Too many attempts. Wait a minute and try again.",
      isUnconfirmedEmail: false,
    });
    expect(
      mapAuthError({ code: "over_email_send_rate_limit", message: "Email rate limit exceeded" })
    ).toEqual({
      message: "Too many attempts. Wait a minute and try again.",
      isUnconfirmedEmail: false,
    });
  });

  it("maps unconfirmed email errors with resend flag", () => {
    expect(mapAuthError({ message: "Email not confirmed" })).toEqual({
      message: "Confirm your email first. Check your inbox.",
      isUnconfirmedEmail: true,
    });
    expect(mapAuthError({ code: "email_not_confirmed" })).toEqual({
      message: "Confirm your email first. Check your inbox.",
      isUnconfirmedEmail: true,
    });
  });

  it("maps network failures", () => {
    expect(mapAuthError({ message: "TypeError: Failed to fetch" })).toEqual({
      message:
        "Couldn't reach the server. Check your connection and try again.",
      isUnconfirmedEmail: false,
    });
  });
});
