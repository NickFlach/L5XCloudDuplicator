import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, Download, AlertCircle, CheckCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface CSVImportDialogProps {
  children: React.ReactNode;
  projectId: string;
}

interface ParsedDevice {
  name: string;
  tagName: string;
  description: string;
  ioAddress: string;
  deviceType: string;
  isValid: boolean;
  errors: string[];
}

export default function CSVImportDialog({ children, projectId }: CSVImportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [csvData, setCsvData] = useState("");
  const [parsedDevices, setParsedDevices] = useState<ParsedDevice[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sampleCSV = `name,tagName,description,ioAddress,deviceType
Motor_001,M1_Start,Motor 1 Start Button,Local:1:I.Data.0,digital_input
Motor_001,M1_Stop,Motor 1 Stop Button,Local:1:I.Data.1,digital_input
Motor_001,M1_Run,Motor 1 Run Output,Local:2:O.Data.0,digital_output
Pump_002,P2_Level,Pump 2 Level Sensor,Local:3:I.Data.0,analog_input`;

  const importMutation = useMutation({
    mutationFn: async (devices: ParsedDevice[]) => {
      const validDevices = devices.filter(d => d.isValid).map(d => ({
        name: d.name,
        tagName: d.tagName,
        description: d.description,
        ioAddress: d.ioAddress,
        deviceType: d.deviceType,
        projectId
      }));

      const response = await fetch('/api/devices/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          devices: validDevices
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      toast({
        title: "Import successful",
        description: `${data.length} devices imported successfully`,
      });
      setIsOpen(false);
      setCsvData("");
      setParsedDevices([]);
      setParseErrors([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const parseCSV = useCallback((csvText: string) => {
    const lines = csvText.trim().split('\n');
    const errors: string[] = [];
    const devices: ParsedDevice[] = [];

    if (lines.length < 2) {
      setParseErrors(["CSV must contain at least a header row and one data row"]);
      setParsedDevices([]);
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const requiredHeaders = ['name', 'tagname', 'description', 'ioaddress', 'devicetype'];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

    if (missingHeaders.length > 0) {
      errors.push(`Missing required columns: ${missingHeaders.join(', ')}`);
    }

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const device: ParsedDevice = {
        name: '',
        tagName: '',
        description: '',
        ioAddress: '',
        deviceType: '',
        isValid: true,
        errors: []
      };

      headers.forEach((header, index) => {
        const value = values[index] || '';
        switch (header) {
          case 'name':
            device.name = value;
            break;
          case 'tagname':
            device.tagName = value;
            break;
          case 'description':
            device.description = value;
            break;
          case 'ioaddress':
            device.ioAddress = value;
            break;
          case 'devicetype':
            device.deviceType = value;
            break;
        }
      });

      // Validate device
      if (!device.name) {
        device.errors.push("Name is required");
        device.isValid = false;
      }
      if (!device.tagName) {
        device.errors.push("Tag name is required");
        device.isValid = false;
      }
      if (!device.description) {
        device.errors.push("Description is required");
        device.isValid = false;
      }
      if (!device.ioAddress) {
        device.errors.push("I/O address is required");
        device.isValid = false;
      }
      if (!['digital_input', 'digital_output', 'analog_input', 'analog_output'].includes(device.deviceType)) {
        device.errors.push("Invalid device type. Must be: digital_input, digital_output, analog_input, or analog_output");
        device.isValid = false;
      }

      devices.push(device);
    }

    setParseErrors(errors);
    setParsedDevices(devices);
  }, []);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setCsvData(text);
        parseCSV(text);
      };
      reader.readAsText(file);
    }
  }, [parseCSV]);

  const handleTextChange = useCallback((text: string) => {
    setCsvData(text);
    if (text.trim()) {
      parseCSV(text);
    } else {
      setParsedDevices([]);
      setParseErrors([]);
    }
  }, [parseCSV]);

  const downloadSample = () => {
    const blob = new Blob([sampleCSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample_devices.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const validDeviceCount = parsedDevices.filter(d => d.isValid).length;
  const invalidDeviceCount = parsedDevices.length - validDeviceCount;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileText className="text-primary mr-2 w-5 h-5" />
            Import Devices from CSV
          </DialogTitle>
          <DialogDescription>
            Import multiple devices at once using a CSV file or paste CSV data directly
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Sample Download */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-slate-900">Need a template?</p>
              <p className="text-xs text-slate-600">Download a sample CSV file to get started</p>
            </div>
            <Button variant="outline" size="sm" onClick={downloadSample}>
              <Download className="w-4 h-4 mr-2" />
              Sample CSV
            </Button>
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-900">Upload CSV File</label>
            <div className="flex items-center space-x-2">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="csv-upload"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById('csv-upload')?.click()}
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                Choose CSV File
              </Button>
            </div>
          </div>

          {/* Text Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-900">Or Paste CSV Data</label>
            <Textarea
              value={csvData}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="name,tagName,description,ioAddress,deviceType&#10;Motor_001,M1_Start,Motor 1 Start Button,Local:1:I.Data.0,digital_input"
              className="h-32 font-mono text-xs"
            />
          </div>

          {/* Parse Errors */}
          {parseErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {parseErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Parsed Results */}
          {parsedDevices.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-slate-900">Parsed Devices</h3>
                <div className="flex space-x-2">
                  {validDeviceCount > 0 && (
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {validDeviceCount} Valid
                    </Badge>
                  )}
                  {invalidDeviceCount > 0 && (
                    <Badge variant="destructive">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      {invalidDeviceCount} Invalid
                    </Badge>
                  )}
                </div>
              </div>

              <div className="max-h-40 overflow-y-auto border rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-2 py-2 text-left">Name</th>
                      <th className="px-2 py-2 text-left">Tag</th>
                      <th className="px-2 py-2 text-left">Type</th>
                      <th className="px-2 py-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {parsedDevices.map((device, index) => (
                      <tr key={index} className={device.isValid ? "" : "bg-red-50"}>
                        <td className="px-2 py-2 font-medium">{device.name}</td>
                        <td className="px-2 py-2 font-mono">{device.tagName}</td>
                        <td className="px-2 py-2">{device.deviceType}</td>
                        <td className="px-2 py-2">
                          {device.isValid ? (
                            <span className="text-green-600">✓</span>
                          ) : (
                            <span className="text-red-600" title={device.errors.join(', ')}>✗</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => importMutation.mutate(parsedDevices)}
              disabled={validDeviceCount === 0 || importMutation.isPending}
              className="bg-primary hover:bg-primary/90"
            >
              Import {validDeviceCount} Device{validDeviceCount !== 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}