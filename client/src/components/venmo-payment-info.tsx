import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Copy, ExternalLink, QrCode, Smartphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VenmoPaymentInfoProps {
  venmoUsername?: string;
  venmoQrCodeUrl?: string;
  paymentAmount?: string;
  driverName: string;
}

export function VenmoPaymentInfo({ 
  venmoUsername, 
  venmoQrCodeUrl, 
  paymentAmount, 
  driverName 
}: VenmoPaymentInfoProps) {
  const { toast } = useToast();

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  const openVenmoApp = () => {
    if (venmoUsername) {
      // Try to open Venmo app with username
      const venmoUrl = `venmo://paycharge?txn=pay&recipients=${venmoUsername.replace('@', '')}${paymentAmount ? `&amount=${paymentAmount.replace('$', '')}` : ''}`;
      window.location.href = venmoUrl;
      
      // Fallback to web version after a delay
      setTimeout(() => {
        const webUrl = `https://venmo.com/${venmoUsername.replace('@', '')}`;
        window.open(webUrl, '_blank');
      }, 1000);
    }
  };

  if (!venmoUsername && !venmoQrCodeUrl) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Payment Information
          </CardTitle>
          <CardDescription>
            Driver hasn't set up Venmo payment yet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Contact {driverName} directly to arrange payment.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          Pay {driverName}
        </CardTitle>
        <CardDescription>
          Use Venmo to send payment for your ride
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {paymentAmount && (
          <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-green-700 dark:text-green-300">Amount to pay:</span>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                {paymentAmount}
              </Badge>
            </div>
          </div>
        )}

        {venmoUsername && (
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-medium mb-2">Venmo Username</h4>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 bg-muted rounded text-sm">
                  {venmoUsername}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(venmoUsername, "Venmo username")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Button 
              onClick={openVenmoApp}
              className="w-full"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open in Venmo App
            </Button>
          </div>
        )}

        {venmoQrCodeUrl && (
          <>
            {venmoUsername && <Separator />}
            <div className="space-y-3">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <QrCode className="h-4 w-4" />
                QR Code
              </h4>
              <div className="flex justify-center">
                <img 
                  src={venmoQrCodeUrl} 
                  alt="Venmo QR Code" 
                  className="w-40 h-40 object-cover rounded-lg border"
                />
              </div>
              <p className="text-xs text-center text-muted-foreground">
                Scan with your Venmo app to send payment
              </p>
            </div>
          </>
        )}

        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Make sure to include a note about your ride</p>
          <p>• Payment is between you and the driver</p>
        </div>
      </CardContent>
    </Card>
  );
}