import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";

interface StatisticsCardProps {
  projectId: string;
}

export default function StatisticsCard({ projectId }: StatisticsCardProps) {
  const { data: devices = [] } = useQuery({
    queryKey: ['/api/devices', { projectId }],
    queryFn: async () => {
      const response = await fetch(`/api/devices?projectId=${projectId}`);
      if (!response.ok) throw new Error('Failed to fetch devices');
      return response.json();
    },
  });

  const stats = {
    filesProcessed: 0, // This would be tracked in a real implementation
    devicesConfigured: devices.length,
    tagsGenerated: 0, // This would be calculated from processing jobs
    successRate: devices.length > 0 ? "100%" : "0%",
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-slate-200">
      <CardContent className="p-4">
        <h3 className="font-semibold text-slate-900 mb-3">Session Statistics</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600">Files Processed</span>
            <span className="text-sm font-medium text-slate-900">{stats.filesProcessed}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600">Devices Configured</span>
            <span className="text-sm font-medium text-slate-900">{stats.devicesConfigured}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600">Tags Generated</span>
            <span className="text-sm font-medium text-slate-900">{stats.tagsGenerated}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-600">Success Rate</span>
            <span className="text-sm font-medium text-green-600">{stats.successRate}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
