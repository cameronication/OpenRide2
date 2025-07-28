# OpenRide User Manual

## Table of Contents
1. [Getting Started](#getting-started)
2. [Account Setup](#account-setup)
3. [Using OpenRide as a Rider](#using-openride-as-a-rider)
4. [Using OpenRide as a Driver](#using-openride-as-a-driver)
5. [Ride Workflow](#ride-workflow)
6. [Communication Features](#communication-features)
7. [Ride History](#ride-history)
8. [Troubleshooting](#troubleshooting)

## Getting Started

### What is OpenRide?
OpenRide is a peer-to-peer ride-sharing platform that connects volunteer drivers with riders through secure access codes. Our community-driven platform provides safe and convenient transportation through a simple, user-friendly interface.

### System Requirements
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection
- Phone number for communication between drivers and riders

## Account Setup

### Creating Your Account
1. Visit the OpenRide website
2. Click "Sign In" and choose to create a new account
3. Enter your email address, name, and create a secure password
4. Verify your email address
5. Add your phone number in the simple setup step
6. Start using OpenRide!

### Phone Number Setup
After creating your Firebase account, you'll be asked to add your phone number in one quick step. Your phone number is essential for:
- Communication between drivers and riders
- Safety and coordination during rides
- Emergency contact purposes

**Note:** Your phone number is only shared with drivers/riders during active rides and is kept private otherwise.

## Using OpenRide as a Rider

### Finding and Requesting Rides

#### Step 1: Switch to Rider Mode
- Click the "Rider" toggle at the top of the screen
- This view shows all rider-specific features

#### Step 2: Save Your Preferred Drivers
1. Click "Add Driver" 
2. Enter the driver's unique 8-character access code
3. The driver will be saved to your list for easy future bookings

#### Step 3: Request a Ride
1. Select a saved driver from your list
2. Enter pickup address (use the search suggestions for accuracy)
3. Enter destination address
4. Select your preferred date and time
5. Click "Request Ride"

**Important:** The submit button will be disabled if the driver is not available at your requested time, with a clear explanation of why.

#### Real-Time Availability
- The system checks driver availability in real-time
- Drivers set their own schedules and availability status
- You'll see immediate feedback if a driver is unavailable

### Managing Your Ride Requests

#### Active Requests
View all your current ride requests in the "My Ride Requests" section:
- **Pending:** Waiting for driver response
- **Accepted:** Driver has confirmed your ride
- **On Their Way:** Driver is coming to pick you up
- **Ride in Progress:** You've been picked up and are traveling to destination

#### Communication
- **Call Driver:** Available for all request statuses
- Use this to coordinate pickup details or ask questions
- Button appears immediately when you request a ride

#### Canceling Requests
- Only available for pending requests
- Click "Cancel Request" if you no longer need the ride
- Be considerate of drivers who may have already planned for your ride

## Using OpenRide as a Driver

### Setting Up Your Driver Profile

#### Step 1: Create Driver Profile
1. Switch to "Driver" mode using the toggle
2. Click "Create Driver Profile"
3. Your unique 8-character driver code will be generated automatically
4. Share this code with potential riders

#### Step 2: Set Your Availability
**Accepting Rides Toggle:**
- Turn on when you want to receive new ride requests
- Turn off when you're not available or have enough rides
- This is your main availability control

**Schedule Management:**
1. Click "Manage Schedule"
2. Set your available hours for each day of the week
3. Enable/disable specific days
4. Riders can only request rides during your scheduled hours

### Managing Ride Requests

#### Incoming Requests
New ride requests appear in "Ride Requests" section showing:
- Rider information and profile
- Pickup and destination addresses
- Requested date and time
- Accept/Decline options

#### The 4-Step Ride Workflow

1. **Accept the Ride**
   - Click "Accept Request" to confirm the ride
   - Rider sees status change to "Accepted"

2. **On My Way**
   - Click "On My Way" when you start driving to pickup
   - Rider sees status change to "On Their Way"
   - Only one ride can be active at a time

3. **Rider Picked Up**
   - Click "Rider Picked Up" when you've collected the rider
   - Status changes to "Ride in Progress"
   - This marks the official start of the ride

4. **Complete Ride**
   - Click "Ride Complete" when you reach the destination
   - Ride moves to completed history
   - You can now start another ride

#### Important Rules
- **One Active Ride Rule:** You can only have one "Ride in Progress" at a time
- Complete your current active ride before starting another
- "On My Way" button is disabled if you already have an active ride

### Communication with Riders
- Call riders directly using the phone button
- Coordinate pickup locations and timing
- Address any questions or concerns

## Ride Workflow

### Complete Ride Journey

**For Riders:**
1. Request ride → Shows as "Pending"
2. Driver accepts → Shows as "Accepted" 
3. Driver starts coming → Shows as "On Their Way"
4. Driver picks you up → Shows as "Ride in Progress"
5. Ride completes → Moves to "Ride History"

**For Drivers:**
1. Receive request → Accept or Decline
2. Click "On My Way" → Start driving to pickup
3. Click "Rider Picked Up" → Begin the official ride
4. Click "Ride Complete" → Finish and move to history

### Status Indicators
- **Green badges:** Active, positive states (Accepted, Ride in Progress)
- **Blue badges:** In-transit states (On Their Way)
- **Gray badges:** Waiting states (Pending)

## Communication Features

### Calling System
- Direct phone dialing between drivers and riders
- Available throughout the entire ride process
- Secure - phone numbers only shared during active rides
- Automatic "tel:" links open your device's phone app

### When to Call
**Riders should call when:**
- Clarifying pickup location details
- Running late or need to change timing
- Having trouble finding the pickup spot
- Any safety concerns

**Drivers should call when:**
- Confirming pickup location
- Reporting traffic delays
- Unable to locate the rider
- Any changes to the plan

## Ride History

### Viewing Past Rides
1. Click "View All" in the Recent Rides section
2. Use filters to find specific rides:
   - Search by rider/driver name
   - Filter by ride status
   - Browse by date

### Export Features
- Export your complete ride history
- Useful for record-keeping or expense tracking
- Available in multiple formats

### Ride Details
Each completed ride shows:
- Other party's information
- Pickup and destination addresses
- Date and time
- Final status
- Option to call for follow-up if needed

## Troubleshooting

### Common Issues

#### "Driver Not Available" Message
**Cause:** Driver is either not accepting rides or outside their scheduled hours
**Solution:** 
- Try a different time within the driver's schedule
- Contact the driver directly to confirm availability
- Choose a different driver

#### Phone Number Issues
**Problem:** Can't enter or save phone number during setup
**Solution:**
- Use format: +1 555 123 4567 (country code + number)
- Remove any extra formatting (parentheses, dots)
- Ensure 7-15 digits total
- The phone number setup appears after creating your account and only asks for this one piece of information

#### Address Validation Problems
**Problem:** Address not recognized or suggestions not working
**Solution:**
- Click suggestions instead of typing the full address
- Use specific street addresses rather than landmarks
- Ensure you have a stable internet connection
- Try shorter, more specific address formats

#### Can't Accept Multiple Rides (Drivers)
**This is by design:** Only one ride can be "in progress" at a time
**Solution:** Complete your current active ride before accepting new ones

#### Profile Setup Keeps Asking for Information
**Problem:** Setup screen won't go away after entering information
**Solution:** 
- This has been fixed - you now only enter your phone number once after signup
- If you still see issues, ensure you've completed the phone number step
- Contact support if the problem persists

### Getting Help

#### Contact Support
- Use the profile menu to access support options
- Report bugs or technical issues
- Request help with account problems

#### Safety Features
- All rides are tracked with timestamps
- Phone numbers are verified and secure
- Complete ride history for accountability
- Direct communication channels always available

### Best Practices

#### For Riders
- Be ready at your pickup location on time
- Communicate clearly about pickup details
- Respect drivers' time and schedules
- Rate and provide feedback after rides

#### For Drivers
- Keep your schedule updated and accurate
- Respond to ride requests promptly
- Communicate any delays or issues
- Maintain your vehicle and driving record

---

## Additional Resources

### Safety Guidelines
- Always verify the driver/rider identity before starting
- Share your ride details with friends or family
- Trust your instincts - cancel if something feels wrong
- Use the calling feature for any concerns

### Community Guidelines
- Be respectful and courteous
- Maintain cleanliness and consideration
- Follow local traffic laws and regulations
- Report any inappropriate behavior

### Technical Support
- Check internet connection for real-time features
- Clear browser cache if experiencing issues
- Ensure location services are enabled
- Update to the latest browser version

---

*This manual covers all current features of OpenRide. For additional support or questions not covered here, please contact our support team through the profile menu.*