import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Ligature, Plus, FileText, Edit, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import CSVImportDialog from "@/components/csv-import-dialog";

const deviceSchema = z.object({
  name: z.string().min(1, "Device name is required"),
  tagName: z.string().min(1, "Tag name is required"),
  description: z.string().min(1, "Description is required"),
  ioAddress: z.string().min(1, "I/O address is required"),
  deviceType: z.enum(["digital_input", "digital_output", "analog_input", "analog_output"]),
  projectId: z.string(),
});

type DeviceFormData = z.infer<typeof deviceSchema>;

interface DeviceTableProps {
  projectId: string;
}

export default function DeviceTable({ projectId }: DeviceTableProps) {
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      projectId,
      deviceType: "digital_input",
    },
  });

  const { data: devices = [], isLoading } = useQuery({
    queryKey: ['/api/devices', { projectId }],
    queryFn: async () => {
      const response = await fetch(`/api/devices?projectId=${projectId}`);
      if (!response.ok) throw new Error('Failed to fetch devices');
      return response.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: DeviceFormData) => {
      const response = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setIsDialogOpen(false);
      form.reset({ projectId, deviceType: "digital_input" });
      toast({ title: "Device created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create device",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<DeviceFormData> }) => {
      const response = await fetch(`/api/devices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setIsDialogOpen(false);
      setEditingDevice(null);
      form.reset({ projectId, deviceType: "digital_input" });
      toast({ title: "Device updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update device",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/devices/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      toast({ title: "Device deleted successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete device",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: DeviceFormData) => {
    if (editingDevice) {
      updateMutation.mutate({ id: editingDevice.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (device: any) => {
    setEditingDevice(device);
    form.reset(device);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this device?')) {
      deleteMutation.mutate(id);
    }
  };

  const openCreateDialog = () => {
    setEditingDevice(null);
    form.reset({ projectId, deviceType: "digital_input" });
    setIsDialogOpen(true);
  };

  const getDeviceTypeBadge = (type: string) => {
    const colors = {
      digital_input: "bg-blue-100 text-blue-800",
      digital_output: "bg-green-100 text-green-800",
      analog_input: "bg-purple-100 text-purple-800",
      analog_output: "bg-orange-100 text-orange-800",
    };
    
    const labels = {
      digital_input: "Digital Input",
      digital_output: "Digital Output",
      analog_input: "Analog Input",
      analog_output: "Analog Output",
    };

    return (
      <Badge className={colors[type as keyof typeof colors]}>
        {labels[type as keyof typeof labels]}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card className="bg-white rounded-xl shadow-sm border border-slate-200">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded"></div>
              <div className="h-4 bg-slate-200 rounded"></div>
              <div className="h-4 bg-slate-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="px-6 py-4 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center">
              <Ligature className="text-primary mr-3 w-5 h-5" />
              Device Configuration
            </h2>
            <p className="text-sm text-slate-600 mt-1">Define devices, tagnames, and I/O mapping</p>
          </div>
          <div className="flex space-x-2">
            <CSVImportDialog projectId={projectId}>
              <Button variant="outline" className="text-slate-600">
                <FileText className="w-4 h-4 mr-2" />
                Import CSV
              </Button>
            </CSVImportDialog>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Device
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingDevice ? "Edit Device" : "Add New Device"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingDevice ? "Update the device configuration below." : "Configure a new device with tag name and I/O mapping."}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Device Name</Label>
                      <Input
                        id="name"
                        {...form.register("name")}
                        placeholder="Device_001"
                      />
                      {form.formState.errors.name && (
                        <p className="text-sm text-red-600 mt-1">
                          {form.formState.errors.name.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="tagName">Tag Name</Label>
                      <Input
                        id="tagName"
                        {...form.register("tagName")}
                        placeholder="M1_Start"
                      />
                      {form.formState.errors.tagName && (
                        <p className="text-sm text-red-600 mt-1">
                          {form.formState.errors.tagName.message}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Input
                      id="description"
                      {...form.register("description")}
                      placeholder="Motor 1 Start Button"
                    />
                    {form.formState.errors.description && (
                      <p className="text-sm text-red-600 mt-1">
                        {form.formState.errors.description.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="ioAddress">I/O Address</Label>
                      <Input
                        id="ioAddress"
                        {...form.register("ioAddress")}
                        placeholder="Local:1:I.Data.0"
                        className="font-mono"
                      />
                      {form.formState.errors.ioAddress && (
                        <p className="text-sm text-red-600 mt-1">
                          {form.formState.errors.ioAddress.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="deviceType">Type</Label>
                      <Select 
                        value={form.watch("deviceType")} 
                        onValueChange={(value) => form.setValue("deviceType", value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="digital_input">Digital Input</SelectItem>
                          <SelectItem value="digital_output">Digital Output</SelectItem>
                          <SelectItem value="analog_input">Analog Input</SelectItem>
                          <SelectItem value="analog_output">Analog Output</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createMutation.isPending || updateMutation.isPending}
                      className="bg-primary hover:bg-primary/90"
                    >
                      {editingDevice ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
      <CardContent className="p-6">
        {devices.length === 0 ? (
          <div className="text-center py-8">
            <Ligature className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No devices configured</h3>
            <p className="text-slate-500 mb-4">Add devices to begin creating your L5X duplication configuration</p>
            <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Device
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Device Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Tag Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    I/O Address
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {devices.map((device: any) => (
                  <tr key={device.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">
                      {device.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900">
                      {device.tagName}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {device.description}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 font-mono">
                      {device.ioAddress}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {getDeviceTypeBadge(device.deviceType)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(device)}
                          className="p-1 text-slate-400 hover:text-primary"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(device.id)}
                          className="p-1 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
