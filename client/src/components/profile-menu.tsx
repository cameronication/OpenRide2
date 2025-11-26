import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { User2, Car, Trash2, Plus, LogOut, Phone, Edit2, Save, X } from "lucide-react";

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
      createdAt: string;
      updatedAt: string;
    };
  };
}

export default function ProfileMenu() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [driverCode, setDriverCode] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");

  // Fetch user profile data (including phone number from database)
  const { data: userProfile } = useQuery<{ phoneNumber?: string; displayName?: string }>({
    queryKey: ["/api/user/profile"],
    enabled: !!user,
    retry: false,
  });

  // Fetch saved drivers
  const { data: savedDrivers = [], isLoading: loadingSavedDrivers } = useQuery<SavedDriverWithDetails[]>({
    queryKey: ["/api/saved-drivers"],
    enabled: !!user,
    staleTime: 0, // Always fetch fresh data
  });

  // Update user profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { displayName?: string; phoneNumber?: string }) => {
      const requests = [];
      if (data.displayName !== undefined) {
        requests.push(apiRequest("PATCH", "/api/user/name", { displayName: data.displayName }));
      }
      if (data.phoneNumber !== undefined) {
        requests.push(apiRequest("PATCH", "/api/user/phone", { phoneNumber: data.phoneNumber }));
      }
      return Promise.all(requests);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setIsEditing(false);
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Unable to update profile",
        variant: "destructive",
      });
    },
  });

  // Add driver mutation
  const addDriverMutation = useMutation({
    mutationFn: async (code: string) => {
      return apiRequest("POST", "/api/saved-drivers", { driverCode: code });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-drivers"] });
      setDriverCode("");
      setShowAddDriver(false);
      toast({
        title: "Driver Added",
        description: "Driver has been added to your list",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Add Driver",
        description: error.message || "Unable to add driver",
        variant: "destructive",
      });
    },
  });

  // Remove driver mutation
  const removeDriverMutation = useMutation({
    mutationFn: async (driverId: string) => {
      return apiRequest("DELETE", `/api/saved-drivers/${driverId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-drivers"] });
      toast({
        title: "Driver Removed",
        description: "Driver has been removed from your list",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Remove Driver",
        description: error.message || "Unable to remove driver",
        variant: "destructive",
      });
    },
  });

  const handleSignOut = async () => {
    window.location.href = "/api/logout";
  };

  const handleAddDriver = () => {
    if (!driverCode.trim()) {
      toast({
        title: "Missing Driver Code",
        description: "Please enter a driver code",
        variant: "destructive",
      });
      return;
    }
    addDriverMutation.mutate(driverCode.trim());
  };

  const handleRemoveDriver = (driverId: string) => {
    removeDriverMutation.mutate(driverId);
  };

  const handleEditProfile = () => {
    setEditName(user?.displayName || "");
    setEditPhone(userProfile?.phoneNumber || "");
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    const updates: { displayName?: string; phoneNumber?: string } = {};
    
    if (editName !== (user?.displayName || "")) {
      updates.displayName = editName;
    }
    if (editPhone !== (userProfile?.phoneNumber || "")) {
      updates.phoneNumber = editPhone;
    }
    
    if (Object.keys(updates).length > 0) {
      updateProfileMutation.mutate(updates);
    } else {
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditName("");
    setEditPhone("");
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 rounded-full p-0" data-testid="button-profile">
          <Avatar className="h-8 w-8">
            <AvatarImage 
              src={user?.photoUrl || user?.profileImageUrl || undefined} 
              alt={`${user?.displayName || 'User'}'s profile`}
              className="object-cover"
            />
            <AvatarFallback>
              {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User2 className="h-5 w-5" />
            Profile
          </DialogTitle>
          <DialogDescription>
            Manage your account and saved drivers
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* User Info */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage 
                    src={user?.photoUrl || user?.profileImageUrl || undefined} 
                    alt={`${user?.displayName || 'User'}'s profile`}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-lg">
                    {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  {isEditing ? (
                    <div className="space-y-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Display name"
                        className="h-8"
                        data-testid="input-edit-name"
                      />
                      <Input
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="Phone number"
                        className="h-8"
                        data-testid="input-edit-phone"
                      />
                    </div>
                  ) : (
                    <>
                      <h3 className="font-medium">{user?.displayName || 'User'}</h3>
                      <p className="text-sm text-muted-foreground">{user?.email}</p>
                      {userProfile?.phoneNumber && (
                        <p className="text-sm text-muted-foreground">{userProfile.phoneNumber}</p>
                      )}
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleSaveProfile}
                        disabled={updateProfileMutation.isPending}
                        data-testid="button-save-profile"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancelEdit}
                        disabled={updateProfileMutation.isPending}
                        data-testid="button-cancel-edit"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleEditProfile}
                      data-testid="button-edit-profile"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>

          <Separator />

          {/* Saved Drivers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium flex items-center gap-2">
                <Car className="h-4 w-4" />
                My Drivers
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddDriver(true)}
                data-testid="button-add-driver"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Driver
              </Button>
            </div>

            {loadingSavedDrivers ? (
              <p className="text-sm text-muted-foreground">Loading drivers...</p>
            ) : savedDrivers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No drivers added yet</p>
            ) : (
              <div className="space-y-2">
                {savedDrivers.map((saved: SavedDriverWithDetails) => (
                  <div key={saved.id} className="flex items-center justify-between p-2 border rounded-lg">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage 
                          src={saved.driver.user.photoUrl || undefined}
                          className="object-cover"
                        />
                        <AvatarFallback className="text-xs">
                          {saved.driver.user.displayName?.charAt(0) || 'D'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">
                          {saved.driver.user.displayName || saved.driver.user.email || 'Driver'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Code: {saved.driver.driverCode}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDriverMutation.mutate(saved.driverId)}
                      disabled={removeDriverMutation.isPending}
                      data-testid={`button-remove-driver-${saved.driverId}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Driver Dialog */}
          {showAddDriver && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Add New Driver</CardTitle>
                <CardDescription>
                  Enter the driver's code to add them to your list
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="driver-code">Driver Code</Label>
                  <Input
                    id="driver-code"
                    placeholder="Enter driver code"
                    value={driverCode}
                    onChange={(e) => setDriverCode(e.target.value.toUpperCase())}
                    maxLength={8}
                    data-testid="input-driver-code"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleAddDriver}
                    disabled={addDriverMutation.isPending}
                    className="flex-1"
                    data-testid="button-confirm-add-driver"
                  >
                    {addDriverMutation.isPending ? "Adding..." : "Add Driver"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowAddDriver(false);
                      setDriverCode("");
                    }}
                    data-testid="button-cancel-add-driver"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Sign Out */}
          <Button
            variant="outline"
            onClick={handleSignOut}
            className="w-full"
            data-testid="button-signout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
