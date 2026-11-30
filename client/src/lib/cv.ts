import { apiRequest } from "./api";
 
/**
 * Opens a private CV in a new tab. The backend checks that the signed-in user may see it
 * and answers with a signed link. The tab is opened first (synchronously) so pop-up blockers allow it.
 */
export async function openCv(path: string): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const res = await apiRequest<{ success: boolean; data: { url: string; fileName: string } }>(path);
    if (tab) {
      tab.opener = null;
      tab.location.href = res.data.url;
    } else {
      window.location.href = res.data.url;
    }
  } catch (error) {
    if (tab) tab.close();
    throw error;
  }
}
 
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
 
export const MAX_CV_BYTES = 5 * 1024 * 1024;
export const CV_ACCEPT = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
 
/** Client-side pre-check (the server validates again). Returns an error message or null. */
export function validateCvFile(file: File): string | null {
  const okExtension = /\.(pdf|doc|docx)$/i.test(file.name);
  if (!okExtension) return "CV must be a PDF, DOC or DOCX file.";
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_CV_BYTES) return "CV is too large. Maximum size is 5 MB.";
  return null;
}
 
