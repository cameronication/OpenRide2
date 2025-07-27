import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { User, Phone, AlertCircle } from "lucide-react";

interface ProfileSetupProps {
  onComplete: () => void;
}

export default function ProfileSetup({ onComplete }: ProfileSetupProps) {
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");

  const setupProfileMutation = useMutation({
    mutationFn: async (data: { displayName: string; phoneNumber: string }) => {
      // Update both display name and phone number
      await apiRequest("PATCH", "/api/user/name", { displayName: data.displayName });
      await apiRequest("PATCH", "/api/user/phone", { phoneNumber: data.phoneNumber });
    },
    onSuccess: () => {
      // Invalidate user profile cache to refetch updated data
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      
      toast({
        title: "Profile Setup Complete",
        description: "Welcome to OpenRide! Your profile has been created successfully.",
      });
      onComplete();
    },
    onError: (error: any) => {
      setError(error.message || "Failed to setup profile");
    },
  });

  const validatePhoneNumber = (phone: string) => {
    // More flexible phone number validation
    // Accepts numbers with optional + prefix, and digits 0-9
    // Minimum 7 digits, maximum 15 digits
    const phoneRegex = /^[\+]?[\d]{7,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)\.]/g, ''));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanName = displayName.trim();
    const cleanPhone = phoneNumber.trim().replace(/[\s\-\(\)\.]/g, '');
    
    if (!cleanName) {
      setError("Please enter your name");
      return;
    }

    if (!cleanPhone) {
      setError("Please enter a phone number");
      return;
    }

    if (!validatePhoneNumber(cleanPhone)) {
      setError("Please enter a valid phone number");
      return;
    }

    setupProfileMutation.mutate({ displayName: cleanName, phoneNumber: cleanPhone });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <User className="h-8 w-8 text-primary" />
          </div>
          <CardTitle>Complete Your Profile</CardTitle>
          <CardDescription>
            Let's set up your OpenRide profile to get started with ride sharing.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="displayName">Your Name *</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="Enter your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={error && !displayName.trim() ? "border-destructive" : ""}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 555 123 4567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className={error && !phoneNumber.trim() ? "border-destructive" : ""}
                autoComplete="tel"
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Alert>
              <Phone className="h-4 w-4" />
              <AlertDescription>
                Your phone number enables direct communication with drivers and riders for coordination and safety during rides.
              </AlertDescription>
            </Alert>

            <Button 
              type="submit" 
              className="w-full"
              disabled={setupProfileMutation.isPending}
            >
              {setupProfileMutation.isPending ? "Setting up..." : "Complete Setup"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}