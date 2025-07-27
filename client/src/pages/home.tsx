import { useState, useEffect } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { Button } from "@/components/ui/button";
import DriverDashboard from "@/components/driver-dashboard";
import RiderDashboard from "@/components/rider-dashboard";
import ProfileMenu from "@/components/profile-menu";
import PhoneNumberPrompt from "@/components/phone-number-prompt";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

type UserRole = 'driver' | 'rider';

export default function Home() {
  const { user, isLoading } = useFirebaseAuth();
  const [userRole, setUserRole] = useState<UserRole>(() => {
    // Persist role state across page refreshes
    const savedRole = localStorage.getItem('openride-user-role');
    return (savedRole as UserRole) || 'rider';
  });
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);

  // Fetch user data to check if phone number is provided
  const { data: userData } = useQuery<User>({
    queryKey: ['/api/user/profile'],
    enabled: !!user,
    retry: false,
  });

  useEffect(() => {
    if (userData && !userData.phoneNumber && !showPhonePrompt) {
      setShowPhonePrompt(true);
    }
    // Close modal when user gets a phone number
    if (userData && userData.phoneNumber && showPhonePrompt) {
      setShowPhonePrompt(false);
    }
  }, [userData, showPhonePrompt]);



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
    // Persist role choice in localStorage
    localStorage.setItem('openride-user-role', role);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Phone Number Prompt Modal */}
      {showPhonePrompt && (
        <PhoneNumberPrompt onComplete={() => setShowPhonePrompt(false)} />
      )}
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
              <ProfileMenu />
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
