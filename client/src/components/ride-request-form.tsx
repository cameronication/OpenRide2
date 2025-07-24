import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Send, MapPin } from "lucide-react";

export default function RideRequestForm() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    driverCode: '',
    pickupAddress: '',
    dropoffAddress: '',
    requestedDate: '',
    requestedTime: '',
    notes: '',
  });

  const submitRequestMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await apiRequest('POST', '/api/rides/request', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rides/my-requests'] });
      setFormData({
        driverCode: '',
        pickupAddress: '',
        dropoffAddress: '',
        requestedDate: '',
        requestedTime: '',
        notes: '',
      });
      toast({
        title: "Success",
        description: "Ride request submitted successfully!",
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
        description: error.message || "Failed to submit ride request",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.driverCode || !formData.pickupAddress || !formData.dropoffAddress || 
        !formData.requestedDate || !formData.requestedTime) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    submitRequestMutation.mutate(formData);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="openride-card">
      <CardHeader>
        <CardTitle>Request a Ride</CardTitle>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Driver Code Input */}
          <div>
            <Label htmlFor="driverCode">Driver Code *</Label>
            <Input
              id="driverCode"
              type="text"
              placeholder="Enter driver code (e.g., DR7X9K)"
              value={formData.driverCode}
              onChange={(e) => handleInputChange('driverCode', e.target.value)}
              className="mt-2"
            />
            <p className="text-xs text-gray-500 mt-1">Ask your driver for their unique code</p>
          </div>
          
          {/* Pickup Location */}
          <div>
            <Label htmlFor="pickupLocation">Pickup Location *</Label>
            <div className="relative mt-2">
              <Input
                id="pickupLocation"
                type="text"
                placeholder="Enter pickup address"
                value={formData.pickupAddress}
                onChange={(e) => handleInputChange('pickupAddress', e.target.value)}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      (position) => {
                        const { latitude, longitude } = position.coords;
                        handleInputChange('pickupAddress', `${latitude}, ${longitude}`);
                        toast({
                          title: "Location obtained",
                          description: "Using your current location",
                        });
                      },
                      () => {
                        toast({
                          title: "Error",
                          description: "Unable to get your location",
                          variant: "destructive",
                        });
                      }
                    );
                  }
                }}
              >
                <MapPin className="h-4 w-4 text-gray-400" />
              </Button>
            </div>
          </div>
          
          {/* Drop-off Location */}
          <div>
            <Label htmlFor="dropoffLocation">Drop-off Location *</Label>
            <Input
              id="dropoffLocation"
              type="text"
              placeholder="Enter destination address"
              value={formData.dropoffAddress}
              onChange={(e) => handleInputChange('dropoffAddress', e.target.value)}
              className="mt-2"
            />
          </div>
          
          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rideDate">Date *</Label>
              <Input
                id="rideDate"
                type="date"
                value={formData.requestedDate}
                onChange={(e) => handleInputChange('requestedDate', e.target.value)}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="rideTime">Time *</Label>
              <Input
                id="rideTime"
                type="time"
                value={formData.requestedTime}
                onChange={(e) => handleInputChange('requestedTime', e.target.value)}
                className="mt-2"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information for the driver..."
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="mt-2"
              rows={3}
            />
          </div>
          
          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full openride-primary-btn"
            disabled={submitRequestMutation.isPending}
          >
            <Send className="h-4 w-4 mr-2" />
            {submitRequestMutation.isPending ? 'Submitting...' : 'Submit Request'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
