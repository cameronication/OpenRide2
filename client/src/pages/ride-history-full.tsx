import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  History, 
  Phone, 
  Download, 
  Search, 
  Filter,
  Calendar,
  MapPin,
  Clock,
  ArrowLeft
} from "lucide-react";
import { Link } from "wouter";
import type { RideRequestWithDetails } from "@shared/schema";

interface RideHistoryFullProps {
  userType: 'driver' | 'rider';
}

export default function RideHistoryFull({ userType }: RideHistoryFullProps) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");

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
    
    window.location.href = `tel:${phoneNumber}`;
    toast({
      title: "Calling...",
      description: `Calling ${userName}`,
    });
  };

  const handleExport = () => {
    if (!filteredRequests.length) {
      toast({
        title: "No Data",
        description: "No rides to export",
        variant: "destructive",
      });
      return;
    }

    const csvContent = generateCSV(filteredRequests);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `ride-history-${userType}-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    toast({
      title: "Export Complete",
      description: "Ride history exported successfully",
    });
  };

  const generateCSV = (data: RideRequestWithDetails[]) => {
    const headers = [
      'Date',
      'Time',
      'Status',
      userType === 'driver' ? 'Rider' : 'Driver',
      'Pickup Address',
      'Dropoff Address',
      'Notes'
    ];

    const rows = data.map(request => {
      const otherUser = userType === 'driver' ? request.rider : request.driver.user;
      const requestDateTime = new Date(`${request.requestedDate}T${request.requestedTime}`);
      
      return [
        requestDateTime.toLocaleDateString(),
        requestDateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        request.status,
        getDisplayName(otherUser),
        request.pickupAddress,
        request.dropoffAddress,
        request.offeredPayment || '',
        request.notes || ''
      ];
    });

    return [headers, ...rows]
      .map(row => row.map(field => `"${field.toString().replace(/"/g, '""')}"`).join(','))
      .join('\n');
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              <div className="h-16 bg-gray-200 rounded"></div>
              <div className="h-16 bg-gray-200 rounded"></div>
              <div className="h-16 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const allRequests = (requests as RideRequestWithDetails[] || []).filter((req: RideRequestWithDetails) => 
    ['completed', 'declined', 'cancelled'].includes(req.status)
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500 text-white">Completed</Badge>;
      case 'declined':
        return <Badge variant="destructive">Declined</Badge>;
      case 'cancelled':
        return <Badge variant="secondary">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getDisplayName = (user: any) => {
    return user.displayName || user.email;
  };

  // Filter and sort rides
  const filteredRequests = allRequests
    .filter(request => {
      const otherUser = userType === 'driver' ? request.rider : request.driver.user;
      const searchMatch = searchTerm === "" || 
        getDisplayName(otherUser).toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.pickupAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.dropoffAddress.toLowerCase().includes(searchTerm.toLowerCase());
      
      const statusMatch = statusFilter === "all" || request.status === statusFilter;
      
      return searchMatch && statusMatch;
    })
    .sort((a, b) => {
      const dateA = new Date(`${a.requestedDate}T${a.requestedTime}`);
      const dateB = new Date(`${b.requestedDate}T${b.requestedTime}`);
      
      switch (sortBy) {
        case 'date-desc':
          return dateB.getTime() - dateA.getTime();
        case 'date-asc':
          return dateA.getTime() - dateB.getTime();
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return dateB.getTime() - dateA.getTime();
      }
    });

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <History className="h-6 w-6" />
              Complete Ride History
            </h1>
            <p className="text-muted-foreground">
              {allRequests.length} total rides • {filteredRequests.length} showing
            </p>
          </div>
        </div>
        
        <Button 
          onClick={handleExport}
          disabled={filteredRequests.length === 0}
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={`Search by ${userType === 'driver' ? 'rider' : 'driver'} name or address...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date-desc">Newest First</SelectItem>
                <SelectItem value="date-asc">Oldest First</SelectItem>
                <SelectItem value="status">By Status</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Ride History */}
      <Card>
        <CardHeader>
          <CardTitle>Ride History</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <History className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">No rides found</p>
              <p className="text-sm">
                {searchTerm || statusFilter !== "all" 
                  ? "Try adjusting your filters" 
                  : "Your ride history will appear here"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request: RideRequestWithDetails) => {
                const otherUser = userType === 'driver' ? request.rider : request.driver.user;
                const requestDateTime = new Date(`${request.requestedDate}T${request.requestedTime}`);
                
                return (
                  <Card key={request.id} className="border-l-4 border-l-gray-200">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage 
                              src={otherUser.photoUrl || undefined}
                              alt={`${getDisplayName(otherUser)}'s profile`}
                              className="object-cover"
                            />
                            <AvatarFallback>
                              {otherUser.displayName?.charAt(0) || otherUser.email?.charAt(0) || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-lg">{getDisplayName(otherUser)}</p>
                            {userType === 'rider' && request.driver.venmoUsername && (
                              <p className="text-sm text-green-600 font-medium">
                                Venmo: {request.driver.venmoUsername}
                              </p>
                            )}
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {requestDateTime.toLocaleDateString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {requestDateTime.toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {getStatusBadge(request.status)}
                          {request.offeredPayment && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              {request.offeredPayment}
                            </Badge>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCall(otherUser.phoneNumber || '', getDisplayName(otherUser))}
                            className="border-green-500 text-green-600 hover:bg-green-50"
                          >
                            <Phone className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Route Information */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div className="flex items-start gap-2">
                          <div className="w-3 h-3 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">Pickup</p>
                            <p className="text-sm text-gray-600">{request.pickupAddress}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3 h-3 text-red-500 mt-2 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Dropoff</p>
                            <p className="text-sm text-gray-600">{request.dropoffAddress}</p>
                          </div>
                        </div>
                      </div>

                      {/* Notes */}
                      {request.notes && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Notes:</span> {request.notes}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}