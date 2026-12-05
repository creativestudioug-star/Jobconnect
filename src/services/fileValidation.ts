export const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
export const ALLOWED_CV_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
export const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const MAX_PROFILE_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

export function validateCvFile(file: File): { valid: boolean; error?: string } {
  const lower = file.name.toLowerCase();
  const hasExt = ALLOWED_CV_EXTENSIONS.some((ext) => lower.endsWith(ext));
  // Some browsers emit empty MIME type for .doc/.docx; require valid extension and reject non-document MIMEs
  const hasBadMime =
    file.type.trim().length > 0 &&
    !ALLOWED_CV_MIME_TYPES.includes(file.type as (typeof ALLOWED_CV_MIME_TYPES)[number]);

  if (!hasExt || hasBadMime) {
    return {
      valid: false,
      error: 'Unsupported CV format. Upload a PDF, DOC, or DOCX file.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected CV file appears to be empty.' };
  }
  if (file.size > MAX_CV_BYTES) {
    return { valid: false, error: 'CV file size must be under 5 MB.' };
  }
  return { valid: true };
}

export function validateImageUploadFile(
  file: File,
  maxBytes: number = MAX_PROFILE_IMAGE_BYTES
): { valid: boolean; error?: string } {
  const lower = file.name.toLowerCase();
  const hasExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasMime = ALLOWED_IMAGE_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
  );

  if (!hasExt || !hasMime) {
    return {
      valid: false,
      error: 'Unsupported image format. Upload PNG, JPG, JPEG, or WebP.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected image file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB upload limit.`,
    };
  }
  return { valid: true };
}

export function sanitizeStorageFileName(fileName: string, fallback = 'file'): string {
  const clean = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${Date.now()}-${clean || fallback}`;
}
