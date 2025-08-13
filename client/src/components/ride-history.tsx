import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { History, Phone } from "lucide-react";
import { Link } from "wouter";
import type { RideRequestWithDetails } from "@shared/schema";

interface RideHistoryProps {
  userType: 'driver' | 'rider';
}

export default function RideHistory({ userType }: RideHistoryProps) {
  const { toast } = useToast();
  const { data: requests, isLoading } = useQuery({
    queryKey: userType === 'driver' ? ['/api/driver/requests'] : ['/api/rides/my-requests'],
    retry: false,
  });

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
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const completedRequests = (requests as RideRequestWithDetails[] || []).filter((req: RideRequestWithDetails) => 
    ['completed', 'declined'].includes(req.status)
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-secondary text-white">Completed</Badge>;
      case 'declined':
        return <Badge variant="destructive">Declined</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getDisplayName = (user: any) => {
    return user.displayName || user.email;
  };

  return (
    <Card className="openride-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Rides</CardTitle>
          <Link href={`/ride-history?type=${userType}`}>
            <Button variant="ghost" className="text-primary hover:text-primary/80">
              View All
            </Button>
          </Link>
        </div>
      </CardHeader>
      
      <CardContent>
        {completedRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No ride history yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {completedRequests.slice(0, 5).map((request: RideRequestWithDetails) => {
              const otherUser = userType === 'driver' ? request.rider : request.driver.user;
              
              return (
                <div key={request.id} className="flex items-center space-x-4 p-3 border border-gray-200 rounded-lg">
                  <Avatar className="h-10 w-10">
                    <AvatarImage 
                      src={otherUser.photoUrl || undefined}
                      alt={`${getDisplayName(otherUser)}'s profile`}
                      className="object-cover"
                    />
                    <AvatarFallback>
                      {otherUser.displayName?.charAt(0) || otherUser.email?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{getDisplayName(otherUser)}</p>
                    {userType === 'rider' && request.driver.venmoUsername && (
                      <p className="text-sm text-green-600 font-medium">
                        Venmo: {request.driver.venmoUsername}
                      </p>
                    )}
                    <p className="text-sm text-gray-500">
                      {new Date(request.createdAt!).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {request.pickupAddress} → {request.dropoffAddress}
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    {getStatusBadge(request.status)}
                    {request.offeredPayment && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        {request.offeredPayment}
                      </Badge>
                    )}
                    {request.status === 'completed' && (
                      <p className="text-sm text-gray-500 mt-1">
                        {Math.floor(Math.random() * 30 + 10)} min
                      </p>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCall(otherUser.phoneNumber || '', getDisplayName(otherUser))}
                      className="p-2 h-8 w-8 border-green-500 text-green-600 hover:bg-green-50"
                    >
                      <Phone className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
