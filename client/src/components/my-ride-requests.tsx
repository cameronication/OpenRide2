import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { MapPin, Navigation, Phone, X } from "lucide-react";
import type { RideRequestWithDetails } from "@shared/schema";

export default function MyRideRequests() {
  const { toast } = useToast();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['/api/rides/my-requests'],
    retry: false,
    refetchInterval: 5000, // Poll every 5 seconds for status updates
  });

  const cancelRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest('PATCH', `/api/rides/${requestId}/status`, { status: 'cancelled' });
    },
    onSuccess: () => {
      // Invalidate both rider and driver queries for bidirectional updates
      queryClient.invalidateQueries({ queryKey: ['/api/rides/my-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/driver/requests'] });
      toast({
        title: "Success",
        description: "Ride request cancelled successfully!",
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
        description: "Failed to cancel ride request",
        variant: "destructive",
      });
    },
  });

  const handleCancelRequest = (requestId: string) => {
    cancelRequestMutation.mutate(requestId);
  };

  const handleCall = (phoneNumber: string, userName: string) => {
    if (!phoneNumber) {
      toast({
        title: "No Phone Number",
        description: "This user hasn't provided a phone number",
        variant: "destructive",
      });
      return;
    }
    
    window.location.href = `tel:${phoneNumber}`;
    toast({
      title: "Calling...",
      description: `Calling ${userName}`,
    });
  };



  if (isLoading) {
    return (
      <Card className="openride-card">
        <CardContent className="pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeRequests = (requests as RideRequestWithDetails[] || []).filter((req: RideRequestWithDetails) => 
    ['pending', 'accepted', 'picked_up', 'in_progress'].includes(req.status)
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'accepted':
        return <Badge className="openride-accent-btn">Accepted</Badge>;
      case 'picked_up':
        return <Badge className="openride-secondary-btn">Picked Up</Badge>;
      case 'in_progress':
        return <Badge className="openride-primary-btn">In Progress</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStatusDescription = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Waiting for driver response';
      case 'accepted':
        return 'Driver is on the way to pickup';
      case 'picked_up':
        return 'En route to destination';
      case 'in_progress':
        return 'Ride in progress';
      default:
        return status;
    }
  };

  return (
    <Card className="openride-card">
      <CardHeader>
        <CardTitle>My Ride Requests</CardTitle>
      </CardHeader>
      
      <CardContent>
        {activeRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Navigation className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No active ride requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeRequests.map((request: RideRequestWithDetails) => (
              <div 
                key={request.id} 
                className={`rounded-lg p-4 ${
                  request.status === 'accepted' || request.status === 'picked_up' || request.status === 'in_progress'
                    ? 'border-l-4 border-accent bg-accent/5'
                    : 'border border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium text-gray-900">
                      Ride to {request.dropoffAddress.split(',')[0]}
                    </p>
                    <p className="text-sm text-gray-600">
                      Driver: {request.driver.user.displayName || request.driver.user.email} ({request.driver.driverCode})
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(`${request.requestedDate}T${request.requestedTime}`).toLocaleDateString()} at{' '}
                      {new Date(`${request.requestedDate}T${request.requestedTime}`).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                    <p className="text-sm font-medium mt-1">{getStatusDescription(request.status)}</p>
                  </div>
                  {getStatusBadge(request.status)}
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-secondary rounded-full"></div>
                    <span className="text-sm text-gray-600">{request.pickupAddress}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <MapPin className="w-3 h-3 text-red-500" />
                    <span className="text-sm text-gray-600">{request.dropoffAddress}</span>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  {(request.status === 'accepted' || request.status === 'picked_up' || request.status === 'in_progress') ? (
                    <Button
                      variant="outline"
                      className="w-full border-primary text-primary hover:bg-primary hover:text-white"
                      onClick={() => handleCall(request.driver.user.phoneNumber || '', request.driver.user.displayName || request.driver.user.email || 'Driver')}
                    >
                      <Phone className="h-4 w-4 mr-2" />
                      Call Driver
                    </Button>
                  ) : request.status === 'pending' ? (
                    <Button
                      variant="outline"
                      className="w-full border-red-300 text-red-600 hover:bg-red-50"
                      onClick={() => handleCancelRequest(request.id)}
                      disabled={cancelRequestMutation.isPending}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel Request
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
