import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Cloud, Microchip, Settings, HelpCircle } from "lucide-react";
import FileUpload from "@/components/file-upload";
import DeviceTable from "@/components/device-table";
import AIChat from "@/components/ai-chat";
import ProcessingSection from "@/components/processing-section";
import StatisticsCard from "@/components/statistics-card";
import HelpDialog from "@/components/help-dialog";
import SettingsDialog from "@/components/settings-dialog";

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
                <HelpDialog>
                  <Button variant="ghost" size="sm" className="p-2 text-slate-400 hover:text-slate-600">
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                </HelpDialog>
                <SettingsDialog>
                  <Button variant="ghost" size="sm" className="p-2 text-slate-400 hover:text-slate-600">
                    <Settings className="w-4 h-4" />
                  </Button>
                </SettingsDialog>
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
