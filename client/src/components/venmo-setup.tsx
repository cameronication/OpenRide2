import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VenmoSetupProps {
  currentVenmoUsername?: string;
}

export function VenmoSetup({ 
  currentVenmoUsername = ""
}: VenmoSetupProps) {
  const [venmoUsername, setVenmoUsername] = useState(currentVenmoUsername);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateVenmoMutation = useMutation({
    mutationFn: async (data: { venmoUsername?: string }) => {
      await apiRequest("PATCH", "/api/driver/venmo", data);
    },
    onSuccess: () => {
      toast({
        title: "Venmo Information Updated",
        description: "Your Venmo payment details have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/driver/profile"] });
    },
    onError: (error) => {
      console.error("Error updating Venmo info:", error);
      toast({
        title: "Update Failed",
        description: "Failed to update Venmo information. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveUsername = () => {
    updateVenmoMutation.mutate({ 
      venmoUsername: venmoUsername || undefined
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Venmo Payment Setup
        </CardTitle>
        <CardDescription>
          Set up your Venmo payment information so riders can easily pay you for rides.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Venmo Username Section */}
        <div className="space-y-3">
          <Label htmlFor="venmo-username" className="text-sm font-medium">
            Venmo Username
          </Label>
          <div className="flex gap-2">
            <Input
              id="venmo-username"
              placeholder="@your-venmo-username"
              value={venmoUsername}
              onChange={(e) => setVenmoUsername(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={handleSaveUsername}
              disabled={updateVenmoMutation.isPending}
              size="sm"
            >
              Save
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Riders will see this username to send you payments
          </p>
        </div>

        {venmoUsername && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              <strong>Preview:</strong> Riders will see your Venmo username "{venmoUsername}" to send payments.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}