import { describe, it, expect } from "vitest";
import {
  MAX_DOCUMENT_SIZE_BYTES,
  detectValidatedFileType,
  sanitizeDisplayFilename,
} from "@/lib/file-validation";

describe("detectValidatedFileType", () => {
  it("accepts valid JPEG, PNG, WebP, and PDF magic bytes", () => {
    expect(detectValidatedFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toEqual({
      mimeType: "image/jpeg",
      ext: "jpg",
    });

    expect(
      detectValidatedFileType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
      )
    ).toEqual({
      mimeType: "image/png",
      ext: "png",
    });

    expect(
      detectValidatedFileType(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
        ])
      )
    ).toEqual({
      mimeType: "image/webp",
      ext: "webp",
    });

    expect(
      detectValidatedFileType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))
    ).toEqual({
      mimeType: "application/pdf",
      ext: "pdf",
    });
  });

  it("rejects empty files, oversized files, and renamed executables / spoofed MIME", () => {
    expect(detectValidatedFileType(new Uint8Array([]))).toBeNull();

    // Windows PE executable (MZ...) renamed to invoice.pdf
    const exeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    expect(detectValidatedFileType(exeBytes)).toBeNull();

    // Plain HTML/script spoofed as image
    const htmlBytes = new TextEncoder().encode("<script>alert(1)</script>");
    expect(detectValidatedFileType(htmlBytes)).toBeNull();

    // Oversized (> 10 MB)
    const oversized = new Uint8Array(MAX_DOCUMENT_SIZE_BYTES + 1);
    oversized[0] = 0x25;
    oversized[1] = 0x50;
    oversized[2] = 0x44;
    oversized[3] = 0x46;
    oversized[4] = 0x2d;
    expect(detectValidatedFileType(oversized)).toBeNull();
  });

  it("sanitizes original filenames safely", () => {
    expect(sanitizeDisplayFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeDisplayFilename("C:\\fakepath\\invoice<1>.pdf")).toBe(
      "invoice_1_.pdf"
    );
  });
});

