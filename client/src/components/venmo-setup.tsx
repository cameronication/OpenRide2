import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Upload, Camera, CreditCard } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "./ObjectUploader";
import type { UploadResult } from "@uppy/core";

interface VenmoSetupProps {
  currentVenmoUsername?: string;
  currentVenmoQrCodeUrl?: string;
}

export function VenmoSetup({ 
  currentVenmoUsername = "", 
  currentVenmoQrCodeUrl = "" 
}: VenmoSetupProps) {
  const [venmoUsername, setVenmoUsername] = useState(currentVenmoUsername);
  const [venmoQrCodeUrl, setVenmoQrCodeUrl] = useState(currentVenmoQrCodeUrl);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateVenmoMutation = useMutation({
    mutationFn: async (data: { venmoUsername?: string; venmoQrCodeUrl?: string }) => {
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

  const handleGetUploadParameters = async () => {
    const response = await fetch("/api/objects/upload", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${localStorage.getItem("firebaseToken")}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to get upload URL");
    }

    const { uploadURL } = await response.json();
    return {
      method: "PUT" as const,
      url: uploadURL,
    };
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const qrCodeUrl = uploadedFile.uploadURL || "";
      setVenmoQrCodeUrl(qrCodeUrl);
      
      // Auto-save the QR code URL
      updateVenmoMutation.mutate({ 
        venmoUsername, 
        venmoQrCodeUrl: qrCodeUrl 
      });
    }
  };

  const handleSaveUsername = () => {
    updateVenmoMutation.mutate({ 
      venmoUsername: venmoUsername || undefined, 
      venmoQrCodeUrl: venmoQrCodeUrl || undefined 
    });
  };

  const handleRemoveQrCode = () => {
    setVenmoQrCodeUrl("");
    updateVenmoMutation.mutate({ 
      venmoUsername, 
      venmoQrCodeUrl: undefined 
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

        <Separator />

        {/* QR Code Section */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Venmo QR Code</Label>
          
          {venmoQrCodeUrl ? (
            <div className="space-y-3">
              <div className="relative inline-block">
                <img 
                  src={venmoQrCodeUrl} 
                  alt="Venmo QR Code" 
                  className="w-32 h-32 object-cover rounded-lg border"
                />
              </div>
              <div className="flex gap-2">
                <ObjectUploader
                  maxNumberOfFiles={1}
                  maxFileSize={5242880} // 5MB
                  onGetUploadParameters={handleGetUploadParameters}
                  onComplete={handleUploadComplete}
                  buttonClassName="h-9"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Replace QR Code
                </ObjectUploader>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleRemoveQrCode}
                  disabled={updateVenmoMutation.isPending}
                >
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={5242880} // 5MB
                onGetUploadParameters={handleGetUploadParameters}
                onComplete={handleUploadComplete}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload QR Code
              </ObjectUploader>
              <p className="text-xs text-muted-foreground">
                Upload your Venmo QR code so riders can scan to pay you directly
              </p>
            </div>
          )}
        </div>

        {venmoUsername && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              <strong>Preview:</strong> Riders will see your Venmo username "{venmoUsername}" 
              {venmoQrCodeUrl && " and can scan your QR code"} to send payments.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}