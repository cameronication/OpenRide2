import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

interface DriverStatus {
  driver: {
    id: string;
    driverCode: string;
    isManuallyAvailable: boolean;
    user: {
      id: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    };
  };
  isOnline: boolean;
  isManuallyAvailable: boolean;
  isScheduledAvailable: boolean;
  lastUpdated: string;
}

export function useDriverStatus(driverCode: string, enabled: boolean = true) {
  const { data, isLoading, error, refetch } = useQuery<DriverStatus>({
    queryKey: [`/api/drivers/${driverCode}/status`],
    enabled: enabled && !!driverCode,
    refetchInterval: 10000, // Poll every 10 seconds
    refetchIntervalInBackground: true,
    retry: 1,
  });

  // Manual refetch function for immediate updates
  const refreshStatus = () => {
    if (enabled && driverCode) {
      refetch();
    }
  };

  return {
    driverStatus: data,
    isLoading,
    error,
    refreshStatus,
    isOnline: data?.isOnline || false,
    lastUpdated: data?.lastUpdated,
  };
}