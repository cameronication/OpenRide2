import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Car, Users, Shield, Clock } from "lucide-react";
import AuthForm from "@/components/auth-form";
import { useState } from "react";

export default function Landing() {
  const [showAuth, setShowAuth] = useState(false);

  if (showAuth) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <AuthForm />
          <div className="text-center mt-4">
            <Button
              variant="ghost"
              onClick={() => setShowAuth(false)}
              className="text-sm text-gray-600"
            >
              ← Back to landing page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="openride-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary">OpenRide</h1>
            </div>
            <Button 
              onClick={() => setShowAuth(true)}
              className="openride-primary-btn"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl mb-6">
            Peer-to-Peer Ride Sharing
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Connect volunteer drivers with riders through secure access codes. 
            A community-driven platform for safe, convenient transportation.
          </p>
          <Button 
            size="lg"
            onClick={() => setShowAuth(true)}
            className="openride-primary-btn text-lg px-8 py-3"
          >
            Get Started
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <Card className="openride-card text-center">
            <CardHeader>
              <Car className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Driver Network</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Join as a volunteer driver and help your community by offering rides on your schedule.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="openride-card text-center">
            <CardHeader>
              <Shield className="h-12 w-12 text-secondary mx-auto mb-4" />
              <CardTitle>Secure Access</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Drivers share unique codes with trusted riders, ensuring safe and controlled access.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="openride-card text-center">
            <CardHeader>
              <Clock className="h-12 w-12 text-accent mx-auto mb-4" />
              <CardTitle>Flexible Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Set your availability and accept or decline ride requests based on your schedule.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="openride-card text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Community First</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Built for communities, by communities. No profit motive, just people helping people.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">How It Works</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-xl font-semibold text-primary mb-4">For Drivers</h3>
              <ol className="space-y-4">
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">1</span>
                  <span className="text-gray-700">Sign up and create your driver profile</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">2</span>
                  <span className="text-gray-700">Set your availability schedule and generate your unique driver code</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">3</span>
                  <span className="text-gray-700">Share your code with trusted riders in your network</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">4</span>
                  <span className="text-gray-700">Accept or decline ride requests and help your community</span>
                </li>
              </ol>
            </div>
            
            <div>
              <h3 className="text-xl font-semibold text-secondary mb-4">For Riders</h3>
              <ol className="space-y-4">
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-secondary text-white rounded-full flex items-center justify-center text-sm font-medium">1</span>
                  <span className="text-gray-700">Sign up and get a driver code from someone you trust</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-secondary text-white rounded-full flex items-center justify-center text-sm font-medium">2</span>
                  <span className="text-gray-700">Enter pickup and drop-off locations with your preferred time</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-secondary text-white rounded-full flex items-center justify-center text-sm font-medium">3</span>
                  <span className="text-gray-700">Submit your ride request and wait for driver confirmation</span>
                </li>
                <li className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-secondary text-white rounded-full flex items-center justify-center text-sm font-medium">4</span>
                  <span className="text-gray-700">Track your ride status and enjoy safe transportation</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
