'use client';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ImagePlus, X, FileImage } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Attachment { id: string; fileName: string; fileUrl: string; type: string; createdAt: string; }

export function ChartUpload({ tradeId }: { tradeId: string }) {
  const qc = useQueryClient();
  const [preview, setPreview] = useState<string | null>(null);

  const { data: attachments = [] } = useQuery<Attachment[]>({
    queryKey: ['attachments', tradeId],
    queryFn: async () => { const r = await fetch(`/api/trades/${tradeId}/attachments`); const d = await r.json() as { data: Attachment[] }; return d.data ?? []; },
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/trades/${tradeId}/attachments`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attachments', tradeId] });
      toast.success('Chart uploaded');
    },
    onError: () => toast.error('Upload failed'),
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => upload.mutate(file));
  }, [upload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxSize: 10 * 1024 * 1024,
  });

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors',
          isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40 hover:bg-muted/30'
        )}
      >
        <input {...getInputProps()} />
        <ImagePlus className="h-6 w-6 text-muted-foreground/50 mx-auto mb-2" />
        <p className="text-xs text-muted-foreground">
          {isDragActive ? 'Drop the chart screenshot here' : 'Drag & drop a chart screenshot, or click to browse'}
        </p>
        <p className="text-[10px] text-muted-foreground/60 mt-1">PNG, JPG up to 10MB</p>
      </div>

      {attachments.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {attachments.map((a) => (
            <button key={a.id} onClick={() => setPreview(a.fileUrl)} className="group relative aspect-video rounded-lg overflow-hidden border border-border bg-muted">
              {a.type === 'IMAGE' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.fileUrl} alt={a.fileName} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><FileImage className="h-6 w-6 text-muted-foreground" /></div>
              )}
            </button>
          ))}
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-8" onClick={() => setPreview(null)}>
          <button className="absolute top-6 right-6 text-muted-foreground hover:text-foreground" onClick={() => setPreview(null)}>
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Chart preview" className="max-w-full max-h-full rounded-lg shadow-2xl" />
        </div>
      )}
    </div>
  );
}
