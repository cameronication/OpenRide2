import { useQuery } from "@tanstack/react-query";
import AvailabilityCard from "./availability-card";
import RideRequestsList from "./ride-requests-list";
import ActiveRides from "./active-rides";
import RideHistory from "./ride-history";
import { VenmoSetup } from "./venmo-setup";
import type { Driver } from "@shared/schema";

export default function DriverDashboard() {
  const { data: driverProfile } = useQuery<Driver>({
    queryKey: ["/api/driver/profile"],
    retry: false,
  });

  return (
    <div className="space-y-8">
      <AvailabilityCard />
      <VenmoSetup 
        currentVenmoUsername={driverProfile?.venmoUsername || ""}
        currentVenmoQrCodeUrl={driverProfile?.venmoQrCodeUrl || ""}
      />
      <RideRequestsList />
      <ActiveRides />
      <RideHistory userType="driver" />
    </div>
  );
}
