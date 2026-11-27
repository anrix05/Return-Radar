"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Eye, FileText, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export type DocumentType = "invoice" | "warranty_card" | "receipt" | "other";

export interface PurchaseDocumentItem {
  id: string;
  original_filename: string;
  doc_type: DocumentType;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

const DOC_TYPE_OPTIONS = [
  { value: "invoice", label: "Invoice" },
  { value: "warranty_card", label: "Warranty card" },
  { value: "receipt", label: "Receipt" },
  { value: "other", label: "Other" },
];

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  invoice: "Invoice",
  warranty_card: "Warranty card",
  receipt: "Receipt",
  other: "Other",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PurchaseDocuments({
  purchaseId,
  initialDocuments,
}: {
  purchaseId: string;
  initialDocuments: PurchaseDocumentItem[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [documents, setDocuments] =
    React.useState<PurchaseDocumentItem[]>(initialDocuments);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [docType, setDocType] = React.useState<DocumentType>("invoice");
  const [uploadProgress, setUploadProgress] = React.useState<number | null>(
    null
  );
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = React.useState<{
    url: string;
    mimeType: string;
    filename: string;
  } | null>(null);
  const [loadingDocId, setLoadingDocId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<PurchaseDocumentItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const handleUpload = () => {
    if (!selectedFile) return;
    setUploadError(null);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("purchaseId", purchaseId);
    formData.append("docType", docType);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        setUploadProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploadProgress(null);
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res.document) {
          setDocuments((prev) => [res.document, ...prev]);
          setSelectedFile(null);
          showToast("Document uploaded.", "success");
          router.refresh();
        } else {
          const msg = res.error ?? "Upload failed.";
          setUploadError(msg);
          showToast(msg, "error");
        }
      } catch {
        setUploadError("Unexpected server response.");
        showToast("Upload failed.", "error");
      }
    };

    xhr.onerror = () => {
      setUploadProgress(null);
      setUploadError("Network error while uploading.");
      showToast("Network error while uploading.", "error");
    };

    xhr.send(formData);
  };

  const handlePreview = async (doc: PurchaseDocumentItem) => {
    setLoadingDocId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        showToast(data.error ?? "Could not load preview.", "error");
        return;
      }
      setPreviewDoc({
        url: data.signedUrl,
        mimeType: data.mimeType,
        filename: data.filename,
      });
    } catch {
      showToast("Could not load preview.", "error");
    } finally {
      setLoadingDocId(null);
    }
  };

  const handleDownload = async (doc: PurchaseDocumentItem) => {
    setLoadingDocId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}?download=1`);
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        showToast(data.error ?? "Could not start download.", "error");
        return;
      }
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = data.filename || doc.original_filename;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      showToast("Could not start download.", "error");
    } finally {
      setLoadingDocId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not delete document.", "error");
        return;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Document deleted.", "default");
      router.refresh();
    } catch {
      showToast("Could not delete document.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Upload box */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FileDropzone
              file={selectedFile}
              onFileSelect={(f) => {
                setUploadError(null);
                setSelectedFile(f);
              }}
              error={uploadError ?? undefined}
              disabled={uploadProgress !== null}
            />
          </div>
          <div className="flex flex-col justify-between gap-3">
            <Select
              label="Document type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              options={DOC_TYPE_OPTIONS}
              disabled={uploadProgress !== null}
            />
            <Button
              variant="primary"
              fullWidth
              disabled={!selectedFile || uploadProgress !== null}
              onClick={handleUpload}
            >
              {uploadProgress !== null
                ? `Uploading ${uploadProgress}%`
                : "Upload document"}
            </Button>
          </div>
        </div>

        {uploadProgress !== null && (
          <div
            role="progressbar"
            aria-valuenow={uploadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]"
          >
            <div
              className="h-full bg-[var(--primary)] transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Document list */}
      {documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No documents uploaded"
          description="Attach your invoice, receipt, or warranty card (JPG, PNG, WebP, or PDF up to 10 MB)."
        />
      ) : (
        <div className="flex flex-col gap-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText
                  className="h-5 w-5 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-body font-medium text-[var(--text)]">
                    {doc.original_filename}
                  </p>
                  <p className="text-caption text-[var(--text-muted)]">
                    {DOC_TYPE_LABELS[doc.doc_type] ?? doc.doc_type} ·{" "}
                    {formatFileSize(doc.size_bytes)} ·{" "}
                    {new Date(doc.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={loadingDocId === doc.id}
                  onClick={() => handlePreview(doc)}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  View
                </Button>
                <Button
                  variant="secondary"
                  disabled={loadingDocId === doc.id}
                  onClick={() => handleDownload(doc)}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setDeleteTarget(doc)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--text)]/50 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${previewDoc.filename}`}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <p className="truncate text-body font-semibold text-[var(--text)]">
                {previewDoc.filename}
              </p>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[var(--bg)] p-4">
              {previewDoc.mimeType === "application/pdf" ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.filename}
                  className="h-[70vh] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)]"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDoc.url}
                  alt={previewDoc.filename}
                  className="mx-auto max-h-[70vh] rounded-[10px] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={`This permanently removes "${deleteTarget?.original_filename ?? "this document"}" from your purchase.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
