import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Settings, Play, CheckCircle, Clock, Download } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface ProcessingSectionProps {
  projectId: string;
  uploadedFile: any;
}

interface ExportOptions {
  includeDescriptions: boolean;
  generateDocumentation: boolean;
  createBackup: boolean;
}

export default function ProcessingSection({ projectId, uploadedFile }: ProcessingSectionProps) {
  const [processingJobId, setProcessingJobId] = useState<number | null>(null);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    includeDescriptions: true,
    generateDocumentation: true,
    createBackup: false,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: devices = [] } = useQuery({
    queryKey: ['/api/devices', { projectId }],
    queryFn: async () => {
      const response = await fetch(`/api/devices?projectId=${projectId}`);
      if (!response.ok) throw new Error('Failed to fetch devices');
      return response.json();
    },
  });

  const { data: processingJob } = useQuery({
    queryKey: ['/api/process', processingJobId],
    queryFn: async () => {
      if (!processingJobId) return null;
      const response = await fetch(`/api/process/${processingJobId}`);
      if (!response.ok) throw new Error('Failed to fetch processing status');
      return response.json();
    },
    enabled: !!processingJobId,
    refetchInterval: (data) => {
      if (data?.status === 'processing') return 2000; // Poll every 2 seconds during processing
      return false;
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!uploadedFile) {
        throw new Error('No L5X file uploaded');
      }
      
      const response = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          l5xFileId: uploadedFile.id,
          exportOptions,
        }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setProcessingJobId(data.id);
      toast({
        title: "Processing started",
        description: "Your L5X files are being generated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start processing",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDownload = () => {
    if (processingJob?.resultFileUrl) {
      const link = document.createElement('a');
      link.href = processingJob.resultFileUrl;
      link.download = 'duplicated_logic.L5X';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const canGenerate = uploadedFile && uploadedFile.isValid && devices.length > 0;
  const isProcessing = processingJob?.status === 'processing';
  const isCompleted = processingJob?.status === 'completed';
  const isFailed = processingJob?.status === 'failed';

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="px-6 py-4 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center">
          <Settings className="text-primary mr-3 w-5 h-5" />
          Processing & Export
        </h2>
        <p className="text-sm text-slate-600 mt-1">Generate and export duplicated L5X files</p>
      </div>
      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Processing Status */}
          <div className="space-y-4">
            <h3 className="font-medium text-slate-900">Processing Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Template Analysis</span>
                <Badge className={uploadedFile?.isValid ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}>
                  {uploadedFile?.isValid ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Complete
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3 mr-1" />
                      Pending
                    </>
                  )}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Device Mapping</span>
                <Badge className={devices.length > 0 ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}>
                  {devices.length > 0 ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Complete ({devices.length} devices)
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3 mr-1" />
                      No devices
                    </>
                  )}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Logic Generation</span>
                <Badge className={
                  isCompleted ? "bg-green-100 text-green-800" :
                  isProcessing ? "bg-blue-100 text-blue-800" :
                  isFailed ? "bg-red-100 text-red-800" :
                  "bg-slate-100 text-slate-600"
                }>
                  {isCompleted ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Complete
                    </>
                  ) : isProcessing ? (
                    <>
                      <div className="w-3 h-3 mr-1 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      Processing ({processingJob?.progress || 0}%)
                    </>
                  ) : isFailed ? (
                    <>
                      <div className="w-3 h-3 mr-1 bg-red-600 rounded-full"></div>
                      Failed
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3 mr-1" />
                      Ready
                    </>
                  )}
                </Badge>
              </div>
            </div>
            
            {/* Generate Button */}
            <Button 
              onClick={() => generateMutation.mutate()}
              disabled={!canGenerate || isProcessing || generateMutation.isPending}
              className="w-full bg-primary hover:bg-primary/90"
            >
              <Play className="w-4 h-4 mr-2" />
              {isProcessing ? "Generating..." : "Generate L5X Files"}
            </Button>

            {!canGenerate && (
              <p className="text-xs text-slate-500 mt-2">
                {!uploadedFile ? "Upload a valid L5X file" : 
                 !uploadedFile.isValid ? "Fix L5X file validation errors" :
                 devices.length === 0 ? "Add at least one device" : ""}
              </p>
            )}
          </div>
          
          {/* Export Options */}
          <div className="space-y-4">
            <h3 className="font-medium text-slate-900">Export Options</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="includeDescriptions"
                  checked={exportOptions.includeDescriptions}
                  onCheckedChange={(checked) => 
                    setExportOptions(prev => ({ ...prev, includeDescriptions: !!checked }))
                  }
                />
                <label htmlFor="includeDescriptions" className="text-sm text-slate-700">
                  Include tag descriptions
                </label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="generateDocumentation"
                  checked={exportOptions.generateDocumentation}
                  onCheckedChange={(checked) => 
                    setExportOptions(prev => ({ ...prev, generateDocumentation: !!checked }))
                  }
                />
                <label htmlFor="generateDocumentation" className="text-sm text-slate-700">
                  Generate documentation
                </label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="createBackup"
                  checked={exportOptions.createBackup}
                  onCheckedChange={(checked) => 
                    setExportOptions(prev => ({ ...prev, createBackup: !!checked }))
                  }
                />
                <label htmlFor="createBackup" className="text-sm text-slate-700">
                  Create backup archive
                </label>
              </div>
            </div>
            
            {/* Download Area */}
            {isCompleted && processingJob?.resultFileUrl && (
              <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Download className="text-green-500 w-5 h-5" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">duplicated_logic.L5X</p>
                      <p className="text-xs text-slate-500">Generated successfully</p>
                    </div>
                  </div>
                  <Button 
                    onClick={handleDownload}
                    variant="outline"
                    className="text-primary hover:text-primary/80"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            )}

            {isFailed && processingJob?.errorMessage && (
              <div className="mt-4 p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-red-800">Error: {processingJob.errorMessage}</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
