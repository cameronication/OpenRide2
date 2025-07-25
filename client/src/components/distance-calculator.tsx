import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Route, Clock, MapPin } from "lucide-react";

interface DistanceCalculatorProps {
  pickupCoordinates: [number, number] | null;
  dropoffCoordinates: [number, number] | null;
}

interface RouteInfo {
  distance: number; // in meters
  duration: number; // in seconds
}

export default function DistanceCalculator({
  pickupCoordinates,
  dropoffCoordinates,
}: DistanceCalculatorProps) {
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pickupCoordinates || !dropoffCoordinates) {
      setRouteInfo(null);
      setError(null);
      return;
    }

    const calculateRoute = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await fetch("/api/geocode/route", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            start: pickupCoordinates,
            end: dropoffCoordinates,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to calculate route");
        }

        const data = await response.json();
        
        if (data.features && data.features[0]) {
          const route = data.features[0].properties;
          setRouteInfo({
            distance: route.segments[0].distance,
            duration: route.segments[0].duration,
          });
        } else {
          throw new Error("No route found");
        }
      } catch (err) {
        console.error("Error calculating route:", err);
        setError("Could not calculate route");
      } finally {
        setIsLoading(false);
      }
    };

    calculateRoute();
  }, [pickupCoordinates, dropoffCoordinates]);

  if (!pickupCoordinates || !dropoffCoordinates) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Route className="h-4 w-4 animate-pulse" />
            <span className="text-sm">Calculating route...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/20 bg-destructive/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-destructive">
            <MapPin className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!routeInfo) {
    return null;
  }

  const distanceKm = (routeInfo.distance / 1000).toFixed(1);
  const durationMinutes = Math.round(routeInfo.duration / 60);
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  const formatDuration = () => {
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <Card className="border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Route className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-800 dark:text-green-300">
              Route Information
            </span>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="bg-white dark:bg-gray-800">
              <MapPin className="h-3 w-3 mr-1" />
              {distanceKm} km
            </Badge>
            <Badge variant="secondary" className="bg-white dark:bg-gray-800">
              <Clock className="h-3 w-3 mr-1" />
              {formatDuration()}
            </Badge>
          </div>
        </div>
        
        <div className="mt-2 text-xs text-green-700 dark:text-green-400">
          Estimated driving time and distance between pickup and dropoff locations
        </div>
      </CardContent>
    </Card>
  );
}