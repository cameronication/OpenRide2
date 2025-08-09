import { useQuery } from "@tanstack/react-query";
import RideRequestForm from "./ride-request-form-new";
import MyRideRequests from "./my-ride-requests";
import RideHistory from "./ride-history";
import { VenmoPaymentInfo } from "./venmo-payment-info";
import type { RideRequestWithDetails } from "@shared/schema";

export default function RiderDashboard() {
  const { data: requests } = useQuery<RideRequestWithDetails[]>({
    queryKey: ['/api/rides/my-requests'],
    retry: false,
  });

  // Find accepted rides that might need payment
  const acceptedRides = (requests || []).filter(req => 
    ['accepted', 'on_my_way', 'in_progress'].includes(req.status)
  );

  return (
    <div className="space-y-8">
      <RideRequestForm />
      <MyRideRequests />
      
      {/* Show Venmo payment info for accepted rides */}
      {acceptedRides.map(ride => (
        <VenmoPaymentInfo
          key={ride.id}
          venmoUsername={ride.driver.venmoUsername || undefined}
          venmoQrCodeUrl={ride.driver.venmoQrCodeUrl || undefined}
          paymentAmount={ride.offeredPayment || undefined}
          driverName={ride.driver.user.displayName || ride.driver.user.email || 'Driver'}
        />
      ))}
      
      <RideHistory userType="rider" />
    </div>
  );
}
