import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Copy, Edit } from "lucide-react";

export default function AvailabilityCard() {
  const { toast } = useToast();
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState<Record<number, {isActive: boolean, startTime: string, endTime: string}>>({
    0: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Sunday
    1: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Monday
    2: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Tuesday
    3: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Wednesday
    4: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Thursday
    5: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Friday
    6: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Saturday
  });

  // Fetch driver profile
  const { data: driver, isLoading } = useQuery<any>({
    queryKey: ['/api/driver/profile'],
    retry: false,
  });

  // Fetch driver schedules
  const { data: schedules = [] } = useQuery<any[]>({
    queryKey: ['/api/driver/schedules'],
    retry: false,
    enabled: !!driver, // Only fetch if driver exists
  });

  // Create driver profile if it doesn't exist
  const createDriverMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/driver/create');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/driver/profile'] });
      toast({
        title: "Success",
        description: "Driver profile created successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create driver profile",
        variant: "destructive",
      });
    },
  });

  // Update availability with optimistic updates
  const updateAvailabilityMutation = useMutation({
    mutationFn: async (isAvailable: boolean) => {
      await apiRequest('PATCH', '/api/driver/availability', { isAvailable });
    },
    onSuccess: () => {
      // Invalidate all related queries to trigger updates
      queryClient.invalidateQueries({ queryKey: ['/api/driver/profile'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers/'] }); // This will invalidate all driver status queries
      queryClient.invalidateQueries({ queryKey: ['/api/saved-drivers'] }); // Update saved drivers for riders
      toast({
        title: "Success",
        description: "Availability updated successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update availability",
        variant: "destructive",
      });
    },
  });

  // Update schedule
  const updateScheduleMutation = useMutation({
    mutationFn: async (scheduleData: any) => {
      await apiRequest('POST', '/api/driver/schedules', scheduleData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/driver/schedules'] });
      setIsScheduleDialogOpen(false);
      toast({
        title: "Success",
        description: "Schedule updated successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update schedule",
        variant: "destructive",
      });
    },
  });

  const handleCopyDriverCode = () => {
    if (driver?.driverCode) {
      navigator.clipboard.writeText(driver.driverCode);
      toast({
        title: "Copied!",
        description: "Driver code copied to clipboard",
      });
    }
  };

  const handleToggleAvailability = (checked: boolean) => {
    updateAvailabilityMutation.mutate(checked);
  };

  const handleSaveSchedule = () => {
    const scheduleArray = Object.entries(scheduleForm).map(([dayOfWeek, schedule]) => ({
      dayOfWeek: parseInt(dayOfWeek),
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      isActive: schedule.isActive,
    }));
    
    updateScheduleMutation.mutate({ schedules: scheduleArray });
  };

  const handleScheduleChange = (dayOfWeek: number, field: string, value: any) => {
    setScheduleForm(prev => ({
      ...prev,
      [dayOfWeek]: {
        ...prev[dayOfWeek],
        [field]: value,
      }
    }));
  };

  // Initialize schedule form when schedules are loaded
  useEffect(() => {
    if (schedules && schedules.length > 0) {
      // Create fresh default schedule for all days
      const defaultSchedule = {
        0: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Sunday
        1: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Monday
        2: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Tuesday
        3: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Wednesday
        4: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Thursday
        5: { isActive: true, startTime: "09:00", endTime: "17:00" },  // Friday
        6: { isActive: false, startTime: "09:00", endTime: "17:00" }, // Saturday
      };
      
      // Override with actual schedule data from database
      schedules.forEach((schedule: any) => {
        const dayOfWeek = schedule.dayOfWeek as keyof typeof defaultSchedule;
        if (defaultSchedule[dayOfWeek]) {
          defaultSchedule[dayOfWeek] = {
            isActive: schedule.isActive,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
          };
        }
      });
      
      setScheduleForm(defaultSchedule);
    }
  }, [schedules]);

  if (isLoading) {
    return (
      <Card className="openride-card">
        <CardContent className="pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!driver) {
    return (
      <Card className="openride-card">
        <CardHeader>
          <CardTitle>Become a Driver</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            Create your driver profile to start accepting ride requests.
          </p>
          <Button 
            onClick={() => createDriverMutation.mutate()}
            disabled={createDriverMutation.isPending}
            className="openride-primary-btn"
          >
            {createDriverMutation.isPending ? "Creating..." : "Create Driver Profile"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <Card className="openride-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Driver Status</CardTitle>
          <div className="flex items-center space-x-3">
            <span className="text-sm font-medium text-gray-700">
              {driver.isManuallyAvailable ? 'Accepting Rides' : 'Not Accepting Rides'}
            </span>
            <Switch
              checked={driver.isManuallyAvailable}
              onCheckedChange={handleToggleAvailability}
              disabled={updateAvailabilityMutation.isPending}
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Current Status */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className={`w-3 h-3 rounded-full ${driver.isManuallyAvailable ? 'bg-secondary' : 'bg-gray-400'}`}></div>
              <span className={`text-sm font-medium ${driver.isManuallyAvailable ? 'text-secondary' : 'text-gray-500'}`}>
                {driver.isManuallyAvailable ? 'Accepting Rides' : 'Not Accepting Rides'}
              </span>
            </div>
            
            {/* Driver Code Display */}
            <div className="openride-driver-code rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">Your Driver Code</p>
                  <p className="text-2xl font-bold text-primary font-mono">{driver.driverCode}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyDriverCode}
                  className="border-primary text-primary hover:bg-primary hover:text-white"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </Button>
              </div>
              <p className="text-xs text-primary mt-2">Share this code with approved riders</p>
            </div>
          </div>
          
          {/* Weekly Schedule Summary */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-900">Weekly Schedule</h3>
            <div className="space-y-2">
              {dayNames.map((day, index) => {
                const daySchedule = scheduleForm[index];
                return (
                  <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">{day}</span>
                    <span className="text-sm text-gray-600">
                      {daySchedule?.isActive 
                        ? `${daySchedule.startTime} - ${daySchedule.endTime}`
                        : 'Not Available'
                      }
                    </span>
                  </div>
                );
              })}
            </div>
            <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  className="w-full mt-3 border-primary text-primary hover:bg-primary hover:text-white"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Schedule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Weekly Schedule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {dayNames.map((day, index) => (
                    <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <div className="flex-1">
                        <Label className="text-sm font-medium">{day}</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={scheduleForm[index]?.isActive || false}
                          onCheckedChange={(checked) => 
                            handleScheduleChange(index, 'isActive', checked)
                          }
                        />
                        <Label className="text-sm">Available</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Label className="text-sm">From</Label>
                        <Input
                          type="time"
                          value={scheduleForm[index]?.startTime || "09:00"}
                          onChange={(e) => 
                            handleScheduleChange(index, 'startTime', e.target.value)
                          }
                          disabled={!scheduleForm[index]?.isActive}
                          className="w-24"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Label className="text-sm">To</Label>
                        <Input
                          type="time"
                          value={scheduleForm[index]?.endTime || "17:00"}
                          onChange={(e) => 
                            handleScheduleChange(index, 'endTime', e.target.value)
                          }
                          disabled={!scheduleForm[index]?.isActive}
                          className="w-24"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end space-x-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => setIsScheduleDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveSchedule}
                    disabled={updateScheduleMutation.isPending}
                    className="bg-primary text-white hover:bg-primary/90"
                  >
                    {updateScheduleMutation.isPending ? "Saving..." : "Save Schedule"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
