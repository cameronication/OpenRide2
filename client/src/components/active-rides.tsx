import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { MapPin, Navigation, Copy, Map, Phone, CheckCircle, UserCheck } from "lucide-react";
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

  const handleOnMyWay = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'on_my_way' });
  };

  const handleRiderPickedUp = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'in_progress' });
  };

  const handleRideComplete = (requestId: string) => {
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

  const activeRequests = (requests as RideRequestWithDetails[] || []).filter((req: RideRequestWithDetails) => 
    ['accepted', 'on_my_way', 'in_progress'].includes(req.status)
  );

  // Check if driver has an active ride (in_progress)
  const hasActiveRide = activeRequests.some(req => req.status === 'in_progress');

  return (
    <Card className="openride-card">
      <CardHeader>
        <CardTitle>Accepted Rides</CardTitle>
      </CardHeader>
      
      <CardContent>
        {activeRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Navigation className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No accepted rides</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeRequests.map((request: RideRequestWithDetails) => (
              <div key={request.id} className="border-l-4 border-primary bg-primary/5 rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage 
                        src={request.rider.photoUrl || undefined}
                        alt={`${request.rider.displayName || 'Rider'}'s profile`}
                        className="object-cover"
                      />
                      <AvatarFallback>
                        {request.rider.displayName?.charAt(0) || request.rider.email?.charAt(0) || 'R'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-gray-900">
                        {request.rider.displayName || request.rider.email}
                      </p>
                      <p className="text-sm text-primary font-medium">
                        {request.status === 'accepted' && 'Ride Accepted'}
                        {request.status === 'on_my_way' && 'On My Way to Pickup'}
                        {request.status === 'in_progress' && 'Ride in Progress'}
                      </p>
                    </div>
                  </div>
                  <Badge className={
                    request.status === 'in_progress' ? "openride-accent-btn" : 
                    request.status === 'on_my_way' ? "openride-secondary-btn" : "openride-primary-btn"
                  }>
                    {request.status === 'in_progress' ? 'Active' : 
                     request.status === 'on_my_way' ? 'En Route' : 'Accepted'}
                  </Badge>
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
                      onClick={() => handleOnMyWay(request.id)}
                      disabled={updateStatusMutation.isPending || hasActiveRide}
                    >
                      <Navigation className="h-4 w-4 mr-2" />
                      {updateStatusMutation.isPending ? "Starting..." : hasActiveRide ? "Complete active ride first" : "On My Way"}
                    </Button>
                  )}
                  
                  {request.status === 'on_my_way' && (
                    <Button
                      className="flex-1 openride-secondary-btn"
                      onClick={() => handleRiderPickedUp(request.id)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      {updateStatusMutation.isPending ? "Picking up..." : "Rider Picked Up"}
                    </Button>
                  )}
                  
                  {request.status === 'in_progress' && (
                    <Button
                      className="flex-1 openride-primary-btn"
                      onClick={() => handleRideComplete(request.id)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      {updateStatusMutation.isPending ? "Completing..." : "Ride Complete"}
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    onClick={() => handleCall(
                      request.rider.phoneNumber || '', 
                      request.rider.displayName || request.rider.email || 'Rider'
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
