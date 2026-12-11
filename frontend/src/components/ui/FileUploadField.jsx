import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { Button } from './Button';

const MB = 1024 * 1024;
const DEFAULT_MAX_IMAGE_MB = 100;
const DEFAULT_MAX_DOC_MB = 10;
const DEFAULT_MAX_VIDEO_MB = 500;

export function FileUploadButton({
  folder,
  accept,
  label = 'Upload File',
  maxImageMb = DEFAULT_MAX_IMAGE_MB,
  maxDocMb = DEFAULT_MAX_DOC_MB,
  maxVideoMb = DEFAULT_MAX_VIDEO_MB,
  onUploaded,
}) {
  const inputRef = useRef(null);
  const { addToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(null);

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const type = (file.type || '').toLowerCase();
    const lowerName = (file.name || '').toLowerCase();
    const isImage = type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/.test(lowerName);
    const isPdf = type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isVideo = type.startsWith('video/') || /\.(mp4|webm)$/.test(lowerName);

    if (isImage && file.size > maxImageMb * MB) {
      addToast({ title: 'Upload Rejected', message: `Image exceeds maximum permitted limit of ${maxImageMb} MB.`, tone: 'warning' });
      e.target.value = '';
      return;
    }
    if (isPdf && file.size > maxDocMb * MB) {
      addToast({ title: 'Upload Rejected', message: `PDF exceeds maximum permitted limit of ${maxDocMb} MB.`, tone: 'warning' });
      e.target.value = '';
      return;
    }
    if (isVideo && file.size > maxVideoMb * MB) {
      addToast({ title: 'Upload Rejected', message: `Video exceeds maximum permitted limit of ${maxVideoMb} MB.`, tone: 'warning' });
      e.target.value = '';
      return;
    }
    if (file.size > Math.max(maxImageMb, maxDocMb, maxVideoMb) * MB) {
      addToast({ title: 'Upload Rejected', message: `File exceeds maximum permitted limit of ${maxVideoMb} MB.`, tone: 'warning' });
      e.target.value = '';
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const res = await adminService.uploadFile(folder, file, {
        onProgress: (pct) => setProgress(pct),
      });
      const data = res?.data;
      addToast({ title: 'Uploaded', message: `${file.name} stored securely.`, tone: 'success' });
      onUploaded?.(data);
    } catch (err) {
      addToast({ title: 'Upload Rejected', message: err?.message || 'Unable to upload file.', tone: 'warning' });
    } finally {
      setUploading(false);
      setProgress(null);
      e.target.value = '';
    }
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div className="inline-flex items-center">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="sr-only"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={uploading}
          leftIcon={Upload}
          onClick={() => inputRef.current?.click()}
        >
          {uploading && typeof progress === 'number' ? `Uploading ${progress}%` : label}
        </Button>
      </div>
      {uploading && typeof progress === 'number' && (
        <div
          role="progressbar"
          aria-label="Upload progress"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1 w-full min-w-[7rem] overflow-hidden rounded-full bg-[#252525]"
        >
          <div
            className="h-full bg-[#B89A5A] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
