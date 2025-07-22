import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Settings, Save, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SettingsDialogProps {
  children: React.ReactNode;
}

interface AppSettings {
  defaultProjectId: string;
  autoSave: boolean;
  includeTimestamp: boolean;
  exportPath: string;
  validationLevel: "strict" | "normal" | "lenient";
  maxFileSize: number;
  aiAssistantEnabled: boolean;
  theme: "light" | "dark" | "auto";
}

export default function SettingsDialog({ children }: SettingsDialogProps) {
  const { toast } = useToast();
  const [settings, setSettings] = useState<AppSettings>({
    defaultProjectId: "default",
    autoSave: true,
    includeTimestamp: true,
    exportPath: "Downloads",
    validationLevel: "normal",
    maxFileSize: 50,
    aiAssistantEnabled: true,
    theme: "light"
  });

  const [isOpen, setIsOpen] = useState(false);

  const handleSave = () => {
    // In a real implementation, this would save to localStorage or API
    localStorage.setItem('l5x-settings', JSON.stringify(settings));
    toast({
      title: "Settings saved",
      description: "Your preferences have been updated successfully",
    });
    setIsOpen(false);
  };

  const handleReset = () => {
    setSettings({
      defaultProjectId: "default",
      autoSave: true,
      includeTimestamp: true,
      exportPath: "Downloads",
      validationLevel: "normal",
      maxFileSize: 50,
      aiAssistantEnabled: true,
      theme: "light"
    });
    toast({
      title: "Settings reset",
      description: "All settings have been restored to defaults",
    });
  };

  const updateSetting = (key: keyof AppSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Settings className="text-primary mr-2 w-5 h-5" />
            Application Settings
          </DialogTitle>
          <DialogDescription>
            Configure your L5X Code Dupe preferences and behavior
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* General Settings */}
          <div>
            <h3 className="font-medium text-slate-900 mb-3">General</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="defaultProject">Default Project ID</Label>
                  <Input
                    id="defaultProject"
                    value={settings.defaultProjectId}
                    onChange={(e) => updateSetting('defaultProjectId', e.target.value)}
                    placeholder="default"
                  />
                </div>
                <div>
                  <Label htmlFor="theme">Theme</Label>
                  <Select value={settings.theme} onValueChange={(value) => updateSetting('theme', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="auto">Auto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="autoSave"
                  checked={settings.autoSave}
                  onCheckedChange={(checked) => updateSetting('autoSave', !!checked)}
                />
                <Label htmlFor="autoSave">Auto-save device configurations</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="includeTimestamp"
                  checked={settings.includeTimestamp}
                  onCheckedChange={(checked) => updateSetting('includeTimestamp', !!checked)}
                />
                <Label htmlFor="includeTimestamp">Include timestamp in exported files</Label>
              </div>
            </div>
          </div>

          <Separator />

          {/* File Processing */}
          <div>
            <h3 className="font-medium text-slate-900 mb-3">File Processing</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="validationLevel">Validation Level</Label>
                  <Select 
                    value={settings.validationLevel} 
                    onValueChange={(value) => updateSetting('validationLevel', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="strict">Strict</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="lenient">Lenient</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="maxFileSize">Max File Size (MB)</Label>
                  <Input
                    id="maxFileSize"
                    type="number"
                    value={settings.maxFileSize}
                    onChange={(e) => updateSetting('maxFileSize', parseInt(e.target.value))}
                    min="1"
                    max="100"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="exportPath">Default Export Path</Label>
                <Input
                  id="exportPath"
                  value={settings.exportPath}
                  onChange={(e) => updateSetting('exportPath', e.target.value)}
                  placeholder="Downloads"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* AI Assistant */}
          <div>
            <h3 className="font-medium text-slate-900 mb-3">AI Assistant</h3>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="aiAssistant"
                checked={settings.aiAssistantEnabled}
                onCheckedChange={(checked) => updateSetting('aiAssistantEnabled', !!checked)}
              />
              <Label htmlFor="aiAssistant">Enable AI assistance and chat features</Label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
            <div className="space-x-2">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} className="bg-primary hover:bg-primary/90">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}