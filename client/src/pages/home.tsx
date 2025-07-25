import { useState } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DriverDashboard from "@/components/driver-dashboard";
import RiderDashboard from "@/components/rider-dashboard";
import { logOut } from "@/lib/firebase";

type UserRole = 'driver' | 'rider';

export default function Home() {
  const { user, isLoading } = useFirebaseAuth();
  const { toast } = useToast();
  const [userRole, setUserRole] = useState<UserRole>('rider');

  const handleSignOut = async () => {
    try {
      await logOut();
      toast({
        title: "Signed Out",
        description: "You have been successfully signed out",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleRoleChange = (role: UserRole) => {
    setUserRole(role);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="openride-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary">OpenRide</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Role Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => handleRoleChange('rider')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    userRole === 'rider'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <i className="fas fa-user mr-2"></i>Rider
                </button>
                <button
                  onClick={() => handleRoleChange('driver')}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    userRole === 'driver'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <i className="fas fa-car mr-2"></i>Driver
                </button>
              </div>
              
              {/* User Profile */}
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage 
                    src={user?.photoUrl || undefined} 
                    alt={`${user?.displayName || 'User'}'s profile`}
                    className="object-cover"
                  />
                  <AvatarFallback>
                    {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <Button
                  variant="ghost"
                  onClick={handleSignOut}
                  className="text-sm"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {userRole === 'driver' ? (
          <DriverDashboard />
        ) : (
          <RiderDashboard />
        )}
      </main>
    </div>
  );
}
