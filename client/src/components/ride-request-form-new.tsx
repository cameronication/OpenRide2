import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useDriverStatus } from "@/hooks/useDriverStatus";
import { CalendarDays, Clock, Users, Send, Wifi, WifiOff } from "lucide-react";
import AddressInput from "@/components/address-input";

interface SavedDriverWithDetails {
  id: string;
  riderId: string;
  driverId: string;
  createdAt: string;
  driver: {
    id: string;
    userId: string;
    driverCode: string;
    isManuallyAvailable: boolean;
    createdAt: string;
    updatedAt: string;
    user: {
      id: string;
      email: string;
      displayName: string;
      photoUrl: string | null;
      firebaseUid: string | null;
      createdAt: string;
      updatedAt: string;
    };
  };
}

export default function RideRequestForm() {
  const { toast } = useToast();
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropoffAddress, setDropoffAddress] = useState("");

  const [requestedDate, setRequestedDate] = useState("");
  const [requestedTime, setRequestedTime] = useState("");
  const [notes, setNotes] = useState("");
  const [availabilityMessage, setAvailabilityMessage] = useState("");

  // Fetch saved drivers
  const { data: savedDrivers = [], isLoading: loadingSavedDrivers } = useQuery<SavedDriverWithDetails[]>({
    queryKey: ["/api/saved-drivers"],
  });

  // Get selected driver details
  const selectedDriver = savedDrivers.find(sd => sd.driver.id === selectedDriverId);
  
  // Use real-time driver status for the selected driver
  const { driverStatus, isOnline, refreshStatus } = useDriverStatus(
    selectedDriver?.driver.driverCode || '', 
    !!selectedDriver
  );

  // Check driver availability mutation
  const checkAvailabilityMutation = useMutation({
    mutationFn: async ({ driverId, requestedDate, requestedTime }: { driverId: string; requestedDate: string; requestedTime: string }) => {
      const response = await apiRequest('POST', '/api/drivers/check-availability', {
        driverId,
        requestedDate,
        requestedTime,
      });
      const data = await response.json();
      return data;
    },
    onSuccess: (data) => {
      if (!data.available) {
        setAvailabilityMessage(data.reason);
      } else {
        setAvailabilityMessage("");
      }
    },
    onError: (error) => {
      console.error("Error checking availability:", error);
      if (error.message.includes('401')) {
        setAvailabilityMessage("Please sign in to check availability");
      } else {
        setAvailabilityMessage("Unable to check driver availability");
      }
    },
  });

  const submitRequestMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/rides/request', {
        driverId: selectedDriverId,
        pickupAddress,
        dropoffAddress,
        requestedDate,
        requestedTime,
        notes,
      });
    },
    onSuccess: () => {
      // Invalidate both rider and driver queries for bidirectional updates
      queryClient.invalidateQueries({ queryKey: ['/api/rides/my-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/driver/requests'] });
      setSelectedDriverId("");
      setPickupAddress("");
      setDropoffAddress("");
      setRequestedDate("");
      setRequestedTime("");
      setNotes("");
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

  // Check availability when date/time/driver changes
  const handleDateTimeChange = () => {
    if (selectedDriverId && requestedDate && requestedTime) {
      checkAvailabilityMutation.mutate({
        driverId: selectedDriverId,
        requestedDate,
        requestedTime,
      });
    } else {
      setAvailabilityMessage("");
    }
  };

  // Auto-check availability when all fields are filled
  useEffect(() => {
    if (selectedDriverId && requestedDate && requestedTime) {
      // Use real-time status instead of static driver data
      if (driverStatus && !driverStatus.isOnline) {
        setAvailabilityMessage("Driver is currently offline");
        return;
      }
      
      // Add a delay to avoid too many requests
      const timer = setTimeout(() => {
        handleDateTimeChange();
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setAvailabilityMessage("");
    }
  }, [selectedDriverId, requestedDate, requestedTime, driverStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedDriverId || !pickupAddress || !dropoffAddress || 
        !requestedDate || !requestedTime) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    submitRequestMutation.mutate();
  };

  // Check if form is ready to submit
  const isFormValid = selectedDriverId && pickupAddress && dropoffAddress && requestedDate && requestedTime;
  const isDriverAvailable = (!availabilityMessage && !checkAvailabilityMutation.isPending) && (driverStatus ? driverStatus.isOnline : true);
  const canSubmit = isFormValid && isDriverAvailable;

  // Get today's date for min date input
  const today = new Date().toISOString().split('T')[0];

  if (loadingSavedDrivers) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Request a Ride
          </CardTitle>
          <CardDescription>Loading your saved drivers...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (savedDrivers.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Request a Ride
          </CardTitle>
          <CardDescription>
            No drivers added yet. Add drivers in your profile menu to request rides.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center p-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Add drivers from your profile menu (top-right) to start requesting rides.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          Request a Ride
        </CardTitle>
        <CardDescription>
          Fill out the details below to request a ride from one of your saved drivers
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Driver Selection */}
          <div className="space-y-2">
            <Label htmlFor="driver-select" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Select Driver *
            </Label>
            <Select 
              value={selectedDriverId} 
              onValueChange={(value) => {
                setSelectedDriverId(value);
                setAvailabilityMessage(""); // Clear message, let real-time status handle it
              }}
            >
              <SelectTrigger>
                {selectedDriver ? (
                  <div className="flex items-center gap-2 w-full">
                    <Avatar className="h-6 w-6">
                      <AvatarImage 
                        src={selectedDriver.driver.user.photoUrl || undefined}
                        className="object-cover"
                      />
                      <AvatarFallback className="text-xs">
                        {selectedDriver.driver.user.displayName?.charAt(0) || 'D'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-left">
                      <span className="font-medium">
                        {selectedDriver.driver.user.displayName || selectedDriver.driver.user.email || 'Driver'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {driverStatus ? (
                        driverStatus.isOnline ? (
                          <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                            <Wifi className="h-2 w-2 mr-1" />
                            Online
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-500 border-gray-200 bg-gray-50">
                            <WifiOff className="h-2 w-2 mr-1" />
                            Offline
                          </Badge>
                        )
                      ) : (
                        <Badge variant="outline" className="text-gray-400 border-gray-200 bg-gray-50">
                          <WifiOff className="h-2 w-2 mr-1" />
                          Checking...
                        </Badge>
                      )}
                    </div>
                  </div>
                ) : (
                  <SelectValue placeholder="Choose a driver" />
                )}
              </SelectTrigger>
              <SelectContent>
                {savedDrivers.map((saved) => {
                  const isSelectedDriver = selectedDriver?.driver.id === saved.driver.id;
                  const statusToShow = isSelectedDriver && driverStatus ? driverStatus.isOnline : saved.driver.isManuallyAvailable;
                  
                  return (
                    <SelectItem 
                      key={saved.driverId} 
                      value={saved.driverId}
                      disabled={!statusToShow}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <Avatar className="h-6 w-6">
                          <AvatarImage 
                            src={saved.driver.user.photoUrl || undefined}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-xs">
                            {saved.driver.user.displayName?.charAt(0) || 'D'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col flex-1">
                          <div className="flex items-center justify-between w-full">
                            <span className="font-medium">
                              {saved.driver.user.displayName || saved.driver.user.email || 'Driver'}
                            </span>
                            <div className="flex items-center gap-1">
                              {statusToShow ? (
                                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                  <Wifi className="h-2 w-2 mr-1" />
                                  Online
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-gray-500 border-gray-200 bg-gray-50">
                                  <WifiOff className="h-2 w-2 mr-1" />
                                  Offline
                                </Badge>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Code: {saved.driver.driverCode}
                            {isSelectedDriver && driverStatus && (
                              <span className="ml-2 text-xs text-blue-600">
                                • Updated {new Date(driverStatus.lastUpdated).toLocaleTimeString()}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Pickup Address */}
          <AddressInput
            label="Pickup Address"
            placeholder="Enter pickup location"
            value={pickupAddress}
            onChange={setPickupAddress}
            required
          />

          {/* Dropoff Address */}
          <AddressInput
            label="Dropoff Address"
            placeholder="Enter destination"
            value={dropoffAddress}
            onChange={setDropoffAddress}
            required
          />

          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date" className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                Date *
              </Label>
              <Input
                id="date"
                type="date"
                min={today}
                value={requestedDate}
                onChange={(e) => {
                  setRequestedDate(e.target.value);
                  // Clear availability message when date changes
                  setAvailabilityMessage("");
                }}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Time *
              </Label>
              <Input
                id="time"
                type="time"
                value={requestedTime}
                onChange={(e) => {
                  setRequestedTime(e.target.value);
                  // Clear availability message when time changes
                  setAvailabilityMessage("");
                }}
                required
              />
            </div>
          </div>

          {/* Driver Availability Status */}
          {(selectedDriverId && requestedDate && requestedTime) && (
            <div className="p-3 rounded-lg border">
              {checkAvailabilityMutation.isPending ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                  <span>Checking driver availability...</span>
                </div>
              ) : availabilityMessage ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-red-600">
                    <span className="font-medium">⚠️ Unavailable:</span>
                    <span>{availabilityMessage}</span>
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={handleDateTimeChange}
                  >
                    Recheck
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-green-600">
                    <span className="font-medium">✅ Available:</span>
                    <span>Driver is available at the requested time</span>
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={handleDateTimeChange}
                  >
                    Recheck
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any special instructions or notes for the driver..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full"
            disabled={submitRequestMutation.isPending || !canSubmit}
          >
            <Send className="h-4 w-4 mr-2" />
            {submitRequestMutation.isPending ? "Submitting..." : 
             !isFormValid ? "Fill in all fields" :
             !isDriverAvailable ? "Driver unavailable" :
             "Submit Request"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}