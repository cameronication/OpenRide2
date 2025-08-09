import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { MapPin, Navigation, CheckCircle, XCircle, DollarSign } from "lucide-react";
import type { RideRequestWithDetails } from "@shared/schema";

export default function RideRequestsList() {
  const { toast } = useToast();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['/api/driver/requests'],
    retry: false,
    refetchInterval: 5000, // Poll every 5 seconds for status updates
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: string }) => {
      await apiRequest('PATCH', `/api/rides/${requestId}/status`, { status });
    },
    onSuccess: () => {
      // Invalidate both rider and driver queries for bidirectional updates
      queryClient.invalidateQueries({ queryKey: ['/api/driver/requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rides/my-requests'] });
      toast({
        title: "Success",
        description: "Request status updated successfully!",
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
        description: "Failed to update request status",
        variant: "destructive",
      });
    },
  });

  const handleAcceptRequest = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'accepted' });
  };

  const handleDeclineRequest = (requestId: string) => {
    updateStatusMutation.mutate({ requestId, status: 'declined' });
  };

  if (isLoading) {
    return (
      <Card className="openride-card">
        <CardContent className="pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const pendingRequests = (requests as RideRequestWithDetails[] || []).filter((req: RideRequestWithDetails) => req.status === 'pending');

  return (
    <Card className="openride-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Ride Requests</CardTitle>
          {pendingRequests.length > 0 && (
            <Badge className="openride-accent-btn">
              {pendingRequests.length} Pending
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        {pendingRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Navigation className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No pending ride requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingRequests.map((request: RideRequestWithDetails) => (
              <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:border-primary transition-colors">
                <div className="flex items-start justify-between mb-3">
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
                      <p className="text-sm text-gray-500">
                        {new Date(`${request.requestedDate}T${request.requestedTime}`).toLocaleDateString()} at{' '}
                        {new Date(`${request.requestedDate}T${request.requestedTime}`).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary">Pending</Badge>
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-3 h-3 bg-secondary rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Pickup</p>
                      <p className="text-sm text-gray-600">{request.pickupAddress}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-3 h-3 text-red-500 mt-2" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Drop-off</p>
                      <p className="text-sm text-gray-600">{request.dropoffAddress}</p>
                    </div>
                  </div>
                  {request.notes && (
                    <div className="flex items-start space-x-3">
                      <div className="w-3 h-3 bg-gray-400 rounded-full mt-2"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Notes</p>
                        <p className="text-sm text-gray-600">{request.notes}</p>
                      </div>
                    </div>
                  )}
                  {request.offeredPayment && (
                    <div className="flex items-start space-x-3">
                      <DollarSign className="w-3 h-3 text-green-500 mt-2" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Payment Offered</p>
                        <p className="text-sm text-green-600 font-semibold">{request.offeredPayment}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                    onClick={() => handleDeclineRequest(request.id)}
                    disabled={updateStatusMutation.isPending}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Decline
                  </Button>
                  <Button
                    className="flex-1 openride-secondary-btn"
                    onClick={() => handleAcceptRequest(request.id)}
                    disabled={updateStatusMutation.isPending}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Accept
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
