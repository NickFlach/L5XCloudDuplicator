import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Cloud, Microchip, Settings, HelpCircle } from "lucide-react";
import FileUpload from "@/components/file-upload";
import DeviceTable from "@/components/device-table";
import AIChat from "@/components/ai-chat";
import ProcessingSection from "@/components/processing-section";
import StatisticsCard from "@/components/statistics-card";

export default function Home() {
  const [projectId] = useState("default");
  const [uploadedFile, setUploadedFile] = useState<any>(null);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Microchip className="text-primary-foreground text-sm" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">L5X Code Dupe</h1>
                  <p className="text-xs text-slate-500">Cloud Edition</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-slate-600">
                <Cloud className="text-primary w-4 h-4" />
                <span>Connected</span>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                  <HelpCircle className="w-4 h-4" />
                </button>
                <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Workspace */}
          <div className="lg:col-span-3 space-y-6">
            {/* File Upload Section */}
            <FileUpload 
              onFileUploaded={setUploadedFile}
              uploadedFile={uploadedFile}
            />

            {/* Device Configuration Section */}
            <DeviceTable projectId={projectId} />

            {/* Processing & Export Section */}
            <ProcessingSection 
              projectId={projectId}
              uploadedFile={uploadedFile}
            />
          </div>

          {/* AI Chat Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <AIChat />
            <StatisticsCard projectId={projectId} />
          </div>
        </div>
      </div>
    </div>
  );
}
