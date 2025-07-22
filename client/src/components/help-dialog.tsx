import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { HelpCircle, FileCode, Microchip, Bot, Settings } from "lucide-react";

interface HelpDialogProps {
  children: React.ReactNode;
}

export default function HelpDialog({ children }: HelpDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <HelpCircle className="text-primary mr-2 w-5 h-5" />
            L5X Code Dupe Help
          </DialogTitle>
          <DialogDescription>
            Learn how to use L5X Code Dupe to duplicate PLC logic for Rockwell ControlLogix systems
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-6">
            {/* Getting Started */}
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center mb-3">
                <FileCode className="text-primary mr-2 w-4 h-4" />
                Getting Started
              </h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p>1. <strong>Upload Template:</strong> Upload your L5X template file containing the base logic you want to duplicate</p>
                <p>2. <strong>Configure Devices:</strong> Add devices with their tag names, descriptions, and I/O addresses</p>
                <p>3. <strong>Generate Logic:</strong> Process your configuration to create duplicated L5X files</p>
                <p>4. <strong>Download:</strong> Export the generated files for import into your ControlLogix project</p>
              </div>
            </div>

            <Separator />

            {/* Device Configuration */}
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center mb-3">
                <Microchip className="text-primary mr-2 w-4 h-4" />
                Device Configuration
              </h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p><strong>Device Name:</strong> Descriptive name for identification (e.g., "Motor_001")</p>
                <p><strong>Tag Name:</strong> PLC tag name following ControlLogix conventions (e.g., "M1_Start")</p>
                <p><strong>Description:</strong> Human-readable description of the device function</p>
                <p><strong>I/O Address:</strong> Physical I/O mapping (e.g., "Local:1:I.Data.0")</p>
                <p><strong>Device Type:</strong> Select from Digital Input/Output or Analog Input/Output</p>
              </div>
            </div>

            <Separator />

            {/* AI Assistant */}
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center mb-3">
                <Bot className="text-primary mr-2 w-4 h-4" />
                AI Assistant
              </h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p>The AI assistant can help with:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>L5X file structure and validation issues</li>
                  <li>Tag naming conventions and best practices</li>
                  <li>I/O addressing patterns for different modules</li>
                  <li>Troubleshooting import/export problems</li>
                  <li>ControlLogix programming guidance</li>
                </ul>
              </div>
            </div>

            <Separator />

            {/* File Formats */}
            <div>
              <h3 className="font-semibold text-slate-900 mb-3">Supported File Formats</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p><strong>L5X Files:</strong> Rockwell Automation ControlLogix export files (up to 50MB)</p>
                <p><strong>CSV Import:</strong> Bulk device configuration via comma-separated values</p>
                <p><strong>Export Formats:</strong> Generated L5X files compatible with Studio 5000</p>
              </div>
            </div>

            <Separator />

            {/* Troubleshooting */}
            <div>
              <h3 className="font-semibold text-slate-900 mb-3">Common Issues</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p><strong>Upload Errors:</strong> Ensure your file has a .L5X extension and is under 50MB</p>
                <p><strong>Validation Failures:</strong> Check that your L5X file is properly exported from Studio 5000</p>
                <p><strong>Generation Issues:</strong> Verify all devices have valid I/O addresses and tag names</p>
                <p><strong>Import Problems:</strong> Ensure generated files match your target ControlLogix version</p>
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}