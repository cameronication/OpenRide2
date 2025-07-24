import AvailabilityCard from "./availability-card";
import RideRequestsList from "./ride-requests-list";
import ActiveRides from "./active-rides";
import RideHistory from "./ride-history";

export default function DriverDashboard() {
  return (
    <div className="space-y-8">
      <AvailabilityCard />
      <RideRequestsList />
      <ActiveRides />
      <RideHistory userType="driver" />
    </div>
  );
}
