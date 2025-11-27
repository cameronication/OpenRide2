import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { Phone, AlertCircle } from "lucide-react";

interface ProfileSetupProps {
  onComplete: () => void;
  userName?: string;
}

export default function ProfileSetup({ onComplete, userName }: ProfileSetupProps) {
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");

  const setupProfileMutation = useMutation({
    mutationFn: async (phoneNumber: string) => {
      await apiRequest("PATCH", "/api/user/phone", { phoneNumber });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      
      toast({
        title: "Phone Number Added",
        description: "Welcome to OpenRide! You're all set to start ride sharing.",
      });
      onComplete();
    },
    onError: (error: any) => {
      setError(error.message || "Failed to setup profile");
    },
  });

  const validatePhoneNumber = (phone: string) => {
    const phoneRegex = /^[\+]?[\d]{7,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)\.]/g, ''));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanPhone = phoneNumber.trim().replace(/[\s\-\(\)\.]/g, '');
    
    if (!cleanPhone) {
      setError("Please enter a phone number");
      return;
    }

    if (!validatePhoneNumber(cleanPhone)) {
      setError("Please enter a valid phone number");
      return;
    }

    setupProfileMutation.mutate(cleanPhone);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Phone className="h-8 w-8 text-primary" />
          </div>
          <CardTitle>Add Your Phone Number</CardTitle>
          <CardDescription>
            {userName ? `Hi ${userName}! ` : ''}Add your phone number to enable communication with drivers and riders.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 555 123 4567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className={error ? "border-destructive" : ""}
                autoComplete="tel"
                autoFocus
                data-testid="input-phone"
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

            <div className="flex gap-2">
              <Button 
                type="submit" 
                className="flex-1"
                disabled={setupProfileMutation.isPending}
                data-testid="button-add-phone"
              >
                {setupProfileMutation.isPending ? "Adding..." : "Add Phone Number"}
              </Button>
              <Button 
                type="button"
                variant="outline"
                className="flex-1"
                onClick={onComplete}
                data-testid="button-skip-phone"
              >
                Skip
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
