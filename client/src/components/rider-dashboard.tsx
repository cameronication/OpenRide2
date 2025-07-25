import RideRequestForm from "./ride-request-form-new";
import MyRideRequests from "./my-ride-requests";
import RideHistory from "./ride-history";

export default function RiderDashboard() {
  return (
    <div className="space-y-8">
      <RideRequestForm />
      <MyRideRequests />
      <RideHistory userType="rider" />
    </div>
  );
}
