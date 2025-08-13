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

import { CalendarDays, Clock, Users, Send } from "lucide-react";
import AddressInput from "@/components/address-input";
import { PaymentField } from "@/components/payment-field";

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
    venmoUsername: string | null;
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
  const [offeredPayment, setOfferedPayment] = useState("");
  const [availabilityMessage, setAvailabilityMessage] = useState("");

  // Fetch saved drivers with auto-refresh for real-time status updates
  const { data: savedDrivers = [], isLoading: loadingSavedDrivers } = useQuery<SavedDriverWithDetails[]>({
    queryKey: ["/api/saved-drivers"],
    refetchInterval: 5000, // Refresh every 5 seconds to get updated driver availability
  });

  // Get selected driver details
  const selectedDriver = savedDrivers.find(sd => sd.driver.id === selectedDriverId);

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
        offeredPayment: offeredPayment ? `$${offeredPayment}` : undefined,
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
      setOfferedPayment("");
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
      const selectedDriver = savedDrivers.find(saved => saved.driverId === selectedDriverId);
      
      // If driver is not accepting rides, show message
      if (selectedDriver && !selectedDriver.driver.isManuallyAvailable) {
        setAvailabilityMessage("Driver is not currently accepting rides");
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
  }, [selectedDriverId, requestedDate, requestedTime, savedDrivers]);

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
  const isDriverAccepting = selectedDriver ? selectedDriver.driver.isManuallyAvailable : true;
  const isDriverAvailable = !availabilityMessage && !checkAvailabilityMutation.isPending;
  const canSubmit = isFormValid && isDriverAccepting && isDriverAvailable;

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
                      {selectedDriver.driver.isManuallyAvailable ? (
                        <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                          Accepting
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-gray-500 border-gray-200 bg-gray-50">
                          Not Accepting
                        </Badge>
                      )}
                    </div>
                  </div>
                ) : (
                  <SelectValue placeholder="Choose a driver" />
                )}
              </SelectTrigger>
              <SelectContent>
                {savedDrivers.map((saved) => (
                  <SelectItem 
                    key={saved.driverId} 
                    value={saved.driverId}
                    disabled={!saved.driver.isManuallyAvailable}
                  >
                    <div className="flex items-center gap-3 w-full py-2">
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage 
                          src={saved.driver.user.photoUrl || undefined}
                          className="object-cover"
                        />
                        <AvatarFallback className="text-sm">
                          {saved.driver.user.displayName?.charAt(0) || 'D'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm truncate">
                            {saved.driver.user.displayName || saved.driver.user.email || 'Driver'}
                          </span>
                          {saved.driver.isManuallyAvailable ? (
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 text-xs ml-2">
                              Accepting
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-gray-500 border-gray-200 bg-gray-50 text-xs ml-2">
                              Not Accepting
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Code: {saved.driver.driverCode}</span>
                          {saved.driver.venmoUsername && (
                            <span className="text-green-600 font-medium">💳 @{saved.driver.venmoUsername}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </SelectItem>
                ))}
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

          {/* Payment Amount */}
          <PaymentField
            value={offeredPayment}
            onChange={setOfferedPayment}
            disabled={submitRequestMutation.isPending}
          />

          {/* Show Driver Venmo Info */}
          {selectedDriver?.driver.venmoUsername && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-800 font-medium">
                    💳 Payment Method
                  </p>
                  <p className="text-xl text-green-700 font-bold">
                    @{selectedDriver.driver.venmoUsername}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    Send payment via Venmo app
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-green-600">
                    {selectedDriver.driver.user.displayName || selectedDriver.driver.user.email}'s account
                  </p>
                </div>
              </div>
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
             !isDriverAccepting ? "Driver not accepting rides" :
             !isDriverAvailable ? "Driver unavailable at this time" :
             "Submit Request"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}