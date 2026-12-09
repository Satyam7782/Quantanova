import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { Button } from './Button';

export function FileUploadButton({ folder, accept, label = 'Upload File', onUploaded }) {
  const inputRef = useRef(null);
  const { addToast } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminService.uploadFile(folder, file);
      const data = res?.data;
      addToast({ title: 'Uploaded', message: `${file.name} stored securely.`, tone: 'success' });
      onUploaded?.(data);
    } catch (err) {
      addToast({ title: 'Upload Rejected', message: err?.message || 'Unable to upload file.', tone: 'warning' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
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
        {label}
      </Button>
    </div>
  );
}
