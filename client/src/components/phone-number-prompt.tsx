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

interface PhoneNumberPromptProps {
  onComplete: () => void;
}

export default function PhoneNumberPrompt({ onComplete }: PhoneNumberPromptProps) {
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");

  const updatePhoneNumberMutation = useMutation({
    mutationFn: async (phone: string) => {
      return apiRequest("PATCH", "/api/user/phone", { phoneNumber: phone });
    },
    onSuccess: () => {
      // Invalidate user profile cache to refetch updated data
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      
      toast({
        title: "Phone Number Added",
        description: "Your phone number has been saved successfully",
      });
      onComplete();
    },
    onError: (error: any) => {
      setError(error.message || "Failed to save phone number");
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

    const cleanPhone = phoneNumber.trim().replace(/[\s\-\(\)\.]/g, '');
    
    if (!cleanPhone) {
      setError("Please enter a phone number");
      return;
    }

    if (!validatePhoneNumber(cleanPhone)) {
      setError("Please enter a valid phone number");
      return;
    }

    updatePhoneNumberMutation.mutate(cleanPhone);
  };

  const handleSkip = () => {
    // Allow users to skip for now, but they won't be able to use calling features
    onComplete();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Phone className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Add Your Phone Number</CardTitle>
          <CardDescription>
            Your phone number is required to enable calling between drivers and riders for coordination.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 555 123 4567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className={error ? "border-destructive" : ""}
                autoComplete="tel"
              />
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your phone number will only be shared with drivers/riders during active rides for safety and coordination purposes.
              </AlertDescription>
            </Alert>

            <div className="flex space-x-3">
              <Button 
                type="submit" 
                className="flex-1"
                disabled={updatePhoneNumberMutation.isPending}
              >
                {updatePhoneNumberMutation.isPending ? "Saving..." : "Save Phone Number"}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1"
                onClick={handleSkip}
              >
                Skip for Now
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}