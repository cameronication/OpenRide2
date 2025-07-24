import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Copy, Edit } from "lucide-react";

export default function AvailabilityCard() {
  const { toast } = useToast();

  // Fetch driver profile
  const { data: driver, isLoading } = useQuery({
    queryKey: ['/api/driver/profile'],
    retry: false,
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

  // Update availability
  const updateAvailabilityMutation = useMutation({
    mutationFn: async (isAvailable: boolean) => {
      await apiRequest('PATCH', '/api/driver/availability', { isAvailable });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/driver/profile'] });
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
              {driver.isManuallyAvailable ? 'Available' : 'Unavailable'}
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
                {driver.isManuallyAvailable ? 'Online & Available' : 'Offline'}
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
              {dayNames.map((day, index) => (
                <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">{day}</span>
                  <span className="text-sm text-gray-600">
                    {index === 1 || index === 2 ? '9:00 AM - 5:00 PM' : 
                     index === 3 ? 'Not Available' : '9:00 AM - 5:00 PM'}
                  </span>
                </div>
              ))}
            </div>
            <Button 
              variant="outline" 
              className="w-full mt-3 border-primary text-primary hover:bg-primary hover:text-white"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Schedule
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
