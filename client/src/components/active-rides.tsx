import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { MapPin, Navigation, Copy, Map, Phone, UserCheck } from "lucide-react";
import type { RideRequestWithDetails } from "@shared/schema";

export default function ActiveRides() {
  const { toast } = useToast();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['/api/driver/requests'],
    retry: false,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: string }) => {
      await apiRequest('PATCH', `/api/rides/${requestId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/driver/requests'] });
      toast({
        title: "Success",
        description: "Ride status updated successfully!",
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
        description: "Failed to update ride status",
        variant: "destructive",
      });
    },
  });

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({
      title: "Copied!",
      description: "Address copied to clipboard",
    });
  };

  const handleSendToMap = (address: string) => {
    const encodedAddress = encodeURIComponent(address);
    window.open(`https://maps.google.com/maps?q=${encodedAddress}`, '_blank');
  };

  const handleMarkPickup = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'picked_up' });
  };

  const handleMarkDropoff = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'completed' });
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
    
    // Open phone dialer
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

  const activeRequests = requests?.filter((req: RideRequestWithDetails) => 
    ['accepted', 'picked_up', 'in_progress'].includes(req.status)
  ) || [];

  return (
    <Card className="openride-card">
      <CardHeader>
        <CardTitle>Active Rides</CardTitle>
      </CardHeader>
      
      <CardContent>
        {activeRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Navigation className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No active rides</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeRequests.map((request: RideRequestWithDetails) => (
              <div key={request.id} className="border-l-4 border-primary bg-primary/5 rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage 
                        src={request.rider.profileImageUrl || undefined}
                        alt={`${request.rider.firstName || 'Rider'}'s profile`}
                        className="object-cover"
                      />
                      <AvatarFallback>
                        {request.rider.firstName?.charAt(0) || request.rider.email?.charAt(0) || 'R'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-gray-900">
                        {request.rider.firstName && request.rider.lastName 
                          ? `${request.rider.firstName} ${request.rider.lastName}`
                          : request.rider.email}
                      </p>
                      <p className="text-sm text-primary font-medium">
                        {request.status === 'accepted' && 'En Route to Pickup'}
                        {request.status === 'picked_up' && 'Rider Picked Up'}
                        {request.status === 'in_progress' && 'In Progress'}
                      </p>
                    </div>
                  </div>
                  <Badge className="openride-primary-btn">Active</Badge>
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-3 h-3 bg-secondary rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Pickup Location</p>
                      <p className="text-sm text-gray-600">{request.pickupAddress}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopyAddress(request.pickupAddress)}
                        className="p-2 h-8 w-8 border-primary text-primary hover:bg-primary hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSendToMap(request.pickupAddress)}
                        className="p-2 h-8 w-8 openride-primary-btn"
                      >
                        <Map className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-3 h-3 text-red-500 mt-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Drop-off Location</p>
                      <p className="text-sm text-gray-600">{request.dropoffAddress}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopyAddress(request.dropoffAddress)}
                        className="p-2 h-8 w-8 border-primary text-primary hover:bg-primary hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSendToMap(request.dropoffAddress)}
                        className="p-2 h-8 w-8 openride-primary-btn"
                      >
                        <Map className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  {request.status === 'accepted' && (
                    <Button
                      className="flex-1 openride-secondary-btn"
                      onClick={() => handleMarkPickup(request.id)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Confirm Pickup
                    </Button>
                  )}
                  {request.status === 'picked_up' && (
                    <Button
                      className="flex-1 openride-secondary-btn"
                      onClick={() => handleMarkDropoff(request.id)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <MapPin className="h-4 w-4 mr-2" />
                      Complete Drop-off
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => handleCall(
                      request.rider.phoneNumber, 
                      request.rider.firstName && request.rider.lastName 
                        ? `${request.rider.firstName} ${request.rider.lastName}`
                        : request.rider.email || 'Rider'
                    )}
                    className="border-green-500 text-green-600 hover:bg-green-50"
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
