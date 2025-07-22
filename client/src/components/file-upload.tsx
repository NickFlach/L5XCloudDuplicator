import { useCallback, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CloudUpload, FileCode, CheckCircle, X, Upload } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface FileUploadProps {
  onFileUploaded: (file: any) => void;
  uploadedFile: any;
}

export default function FileUpload({ onFileUploaded, uploadedFile }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/l5x/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      onFileUploaded(data.file);
      if (data.validation.isValid) {
        toast({
          title: "File uploaded successfully",
          description: "L5X file is valid and ready for processing",
        });
      } else {
        toast({
          title: "File uploaded with warnings",
          description: `${data.validation.errors.length} validation errors found`,
          variant: "destructive",
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/l5x'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.toLowerCase().endsWith('.l5x')) {
        uploadMutation.mutate(file);
      } else {
        toast({
          title: "Invalid file type",
          description: "Please upload a valid L5X file",
          variant: "destructive",
        });
      }
    }
  }, [uploadMutation, toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      uploadMutation.mutate(file);
    }
  }, [uploadMutation]);

  const removeFile = () => {
    onFileUploaded(null);
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="px-6 py-4 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center">
          <Upload className="text-primary mr-3 w-5 h-5" />
          Template L5X File
        </h2>
        <p className="text-sm text-slate-600 mt-1">Upload your template L5X file to begin duplication</p>
      </div>
      <CardContent className="p-6">
        {!uploadedFile ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              dragActive
                ? "border-primary bg-primary/5"
                : "border-slate-300 hover:border-primary/50"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            <input
              id="file-upload"
              type="file"
              accept=".l5x"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="space-y-4">
              <div className="w-12 h-12 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
                <CloudUpload className="text-slate-500 w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {uploadMutation.isPending
                    ? "Uploading and validating..."
                    : "Drop your L5X file here, or click to browse"}
                </p>
                <p className="text-xs text-slate-500 mt-1">Supports .L5X files up to 50MB</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <FileCode className="text-primary w-5 h-5" />
              <div>
                <p className="text-sm font-medium text-slate-900">{uploadedFile.originalName}</p>
                <p className="text-xs text-slate-500">
                  {(uploadedFile.fileSize / (1024 * 1024)).toFixed(1)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  uploadedFile.isValid
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                <CheckCircle className="w-3 h-3 mr-1" />
                {uploadedFile.isValid ? "Valid" : "Invalid"}
              </span>
              <Button variant="ghost" size="sm" onClick={removeFile}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
