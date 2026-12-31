"use client";

import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface ImageFieldProps {
  id: string;
  label: string;
  value: string;
  disabled: boolean;
  onUploadChange: (started: boolean) => void;
  onChange: (url: string) => void;
}

export function ImageField({ id, label, value, onChange, onUploadChange, disabled }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const handleUpload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024 || !file.size) {
      setError("יש לבחור תמונה שאינה ריקה, בגודל של עד 5 מגה־בייט.");
      return;
    }
    setError("");
    onUploadChange(true);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || typeof data.url !== "string" || !data.url.startsWith("/uploads/")) throw new Error(data.error ?? "Upload failed");
      onChange(data.url);
    } catch {
      setError("העלאת התמונה נכשלה. בדקו את סוג הקובץ ואת החיבור ונסו שוב.");
    } finally {
      onUploadChange(false);
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        disabled={disabled || uploading}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        dir="ltr"
        className="text-left"
        placeholder="/uploads/image.jpg"
      />
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
            e.target.value = "";
          }}
        />
        <Button type="button" size="sm" variant="outline" disabled={disabled || uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? "מעלה..." : "העלאת תמונה"}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="mt-2 h-24 w-full max-w-xs object-cover border border-terex-gray" />
      )}
    </div>
  );
}
