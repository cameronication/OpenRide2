import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupFirebaseAuth, verifyFirebaseToken } from "./firebaseAuth";
import { insertDriverSchema, insertRideRequestSchema, drivers, users, driverSchedules, rideRequests } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Firebase auth
  await setupFirebaseAuth(app);

  // Driver routes
  app.get('/api/driver/profile', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const driver = await storage.getDriverByUserId(userId);
      
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      res.json(driver);
    } catch (error) {
      console.error("Error fetching driver profile:", error);
      res.status(500).json({ message: "Failed to fetch driver profile" });
    }
  });

  app.post('/api/driver/create', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      
      // Check if driver already exists
      const existingDriver = await storage.getDriverByUserId(userId);
      if (existingDriver) {
        return res.status(400).json({ message: "Driver profile already exists" });
      }
      
      const driverCode = await storage.generateDriverCode();
      const driverData = {
        userId,
        driverCode,
        isManuallyAvailable: true,
      };
      
      const driver = await storage.createDriver(driverData);
      res.json(driver);
    } catch (error) {
      console.error("Error creating driver:", error);
      res.status(500).json({ message: "Failed to create driver profile" });
    }
  });

  app.patch('/api/driver/availability', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const { isAvailable } = req.body;
      
      const driver = await storage.getDriverByUserId(userId);
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      await storage.updateDriverAvailability(driver.id, isAvailable);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating availability:", error);
      res.status(500).json({ message: "Failed to update availability" });
    }
  });

  app.get('/api/driver/schedules', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const driver = await storage.getDriverByUserId(userId);
      
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      const schedules = await storage.getDriverSchedules(driver.id);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching schedules:", error);
      res.status(500).json({ message: "Failed to fetch schedules" });
    }
  });

  app.post('/api/driver/schedules', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const { schedules } = req.body;
      
      if (!schedules || !Array.isArray(schedules)) {
        return res.status(400).json({ message: "Invalid schedule data" });
      }
      
      const driver = await storage.getDriverByUserId(userId);
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      await storage.updateDriverSchedules(driver.id, schedules);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating schedules:", error);
      res.status(500).json({ message: "Failed to update schedules" });
    }
  });

  // Saved drivers routes
  app.get('/api/saved-drivers', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      console.log(`Fetching saved drivers for user: ${userId}`);
      const savedDrivers = await storage.getSavedDrivers(userId);
      console.log(`Found ${savedDrivers.length} saved drivers for user ${userId}`);
      res.json(savedDrivers);
    } catch (error) {
      console.error("Error fetching saved drivers:", error);
      res.status(500).json({ message: "Failed to fetch saved drivers" });
    }
  });

  app.post('/api/saved-drivers', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { driverCode } = req.body;
      
      if (!driverCode) {
        return res.status(400).json({ message: "Driver code is required" });
      }

      // Find driver by code
      const driver = await storage.getDriverByCode(driverCode);
      if (!driver) {
        return res.status(404).json({ message: "Driver not found with this code" });
      }

      // Check if already saved
      const existingSaved = await storage.getSavedDrivers(req.user.uid);
      const alreadySaved = existingSaved.some(saved => saved.driverId === driver.id);
      
      if (alreadySaved) {
        return res.status(400).json({ message: "Driver already added to your list" });
      }

      const savedDriver = await storage.saveDriver({
        riderId: req.user.uid,
        driverId: driver.id,
      });
      
      res.json(savedDriver);
    } catch (error) {
      console.error("Error saving driver:", error);
      res.status(500).json({ message: "Failed to save driver" });
    }
  });

  app.delete('/api/saved-drivers/:driverId', verifyFirebaseToken, async (req: any, res) => {
    try {
      await storage.removeSavedDriver(req.user.uid, req.params.driverId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing saved driver:", error);
      res.status(500).json({ message: "Failed to remove saved driver" });
    }
  });

  app.get('/api/driver/requests', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const driver = await storage.getDriverByUserId(userId);
      
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      const requests = await storage.getRideRequestsByDriverId(driver.id);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching ride requests:", error);
      res.status(500).json({ message: "Failed to fetch ride requests" });
    }
  });

  // Get driver status by driver code (for real-time updates)
  app.get('/api/drivers/:driverCode/status', async (req, res) => {
    try {
      const { driverCode } = req.params;
      
      const [driver] = await db
        .select({
          id: drivers.id,
          driverCode: drivers.driverCode,
          isManuallyAvailable: drivers.isManuallyAvailable,
          user: {
            id: users.id,
            displayName: users.displayName,
            email: users.email,
            photoUrl: users.photoUrl,
          }
        })
        .from(drivers)
        .innerJoin(users, eq(drivers.userId, users.id))
        .where(eq(drivers.driverCode, driverCode))
        .limit(1);

      if (!driver) {
        return res.status(404).json({ message: "Driver not found" });
      }

      // Get current schedule for today
      const today = new Date().getDay(); // 0-6 (Sunday-Saturday)
      const currentTime = new Date().toTimeString().slice(0, 5); // HH:MM format
      
      const [schedule] = await db
        .select()
        .from(driverSchedules)
        .where(and(
          eq(driverSchedules.driverId, driver.id),
          eq(driverSchedules.dayOfWeek, today),
          eq(driverSchedules.isActive, true)
        ))
        .limit(1);

      let isScheduledAvailable = false;
      if (schedule) {
        // Check if current time is within schedule
        isScheduledAvailable = currentTime >= schedule.startTime && currentTime <= schedule.endTime;
      }

      res.json({
        driver: driver,
        isOnline: driver.isManuallyAvailable && isScheduledAvailable,
        isManuallyAvailable: driver.isManuallyAvailable,
        isScheduledAvailable: isScheduledAvailable,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error fetching driver status:", error);
      res.status(500).json({ message: "Failed to fetch driver status" });
    }
  });

  // Check driver availability
  app.post('/api/drivers/check-availability', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { driverId, requestedDate, requestedTime } = req.body;
      
      if (!driverId || !requestedDate || !requestedTime) {
        return res.status(400).json({ message: "Driver ID, date, and time are required" });
      }

      // Get the driver info by driverId (not the requesting user)
      const driver = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1);
      if (driver.length === 0) {
        return res.status(404).json({ message: "Driver not found" });
      }

      // Check if driver is manually available
      if (!driver[0].isManuallyAvailable) {
        return res.json({ 
          available: false, 
          reason: "Driver is not accepting rides right now" 
        });
      }

      // Check if driver has schedule for the requested time
      const isAvailable = await storage.isDriverAvailableAtTime(driverId, requestedDate, requestedTime);
      
      if (!isAvailable) {
        return res.json({ 
          available: false, 
          reason: "Driver is not available at the requested time" 
        });
      }

      res.json({ available: true });
    } catch (error) {
      console.error("Error checking driver availability:", error);
      res.status(500).json({ message: "Failed to check driver availability" });
    }
  });

  // Ride request routes
  app.post('/api/rides/request', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      
      const requestData = insertRideRequestSchema.parse({
        ...req.body,
        riderId: userId,
      });

      // Check if driver is available at the requested time
      const isAvailable = await storage.isDriverAvailableAtTime(
        requestData.driverId,
        requestData.requestedDate,
        requestData.requestedTime
      );

      if (!isAvailable) {
        return res.status(400).json({ 
          message: "Driver is not available at the requested time. Please check their schedule and try a different time." 
        });
      }

      // Check if driver is manually available
      const driver = await db.select().from(drivers).where(eq(drivers.id, requestData.driverId)).limit(1);
      if (driver.length === 0) {
        return res.status(404).json({ message: "Driver not found" });
      }

      if (!driver[0].isManuallyAvailable) {
        return res.status(400).json({ 
          message: "Driver is currently offline" 
        });
      }
      
      const rideRequest = await storage.createRideRequest(requestData);
      
      res.json(rideRequest);
    } catch (error) {
      console.error("Error creating ride request:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create ride request" });
    }
  });

  app.get('/api/rides/my-requests', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const requests = await storage.getRideRequestsByRiderId(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching ride requests:", error);
      res.status(500).json({ message: "Failed to fetch ride requests" });
    }
  });

  app.patch('/api/rides/:requestId/status', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { requestId } = req.params;
      const { status } = req.body;
      
      const validStatuses = ['pending', 'accepted', 'declined', 'on_my_way', 'in_progress', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      // Special validation for 'in_progress' status - only one active ride allowed per driver
      if (status === 'in_progress') {
        const userId = req.user?.uid;
        if (!userId) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        // Get driver profile
        const driver = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
        if (driver.length === 0) {
          return res.status(404).json({ message: "Driver profile not found" });
        }

        // Check if driver already has an active ride (in_progress)
        const activeRides = await db
          .select()
          .from(rideRequests)
          .where(and(
            eq(rideRequests.driverId, driver[0].id),
            eq(rideRequests.status, 'in_progress')
          ));

        if (activeRides.length > 0) {
          return res.status(400).json({ 
            message: "You can only have one active ride at a time. Please complete your current ride first." 
          });
        }
      }
      
      const updated = await storage.updateRideRequestStatus(requestId, status);
      res.json(updated);
    } catch (error) {
      console.error("Error updating ride request status:", error);
      res.status(500).json({ message: "Failed to update ride request status" });
    }
  });

  app.get('/api/rides/:requestId', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { requestId } = req.params;
      const request = await storage.getRideRequest(requestId);
      
      if (!request) {
        return res.status(404).json({ message: "Ride request not found" });
      }
      
      res.json(request);
    } catch (error) {
      console.error("Error fetching ride request:", error);
      res.status(500).json({ message: "Failed to fetch ride request" });
    }
  });

  // Get user profile
  app.get('/api/user/profile', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Update user phone number
  app.patch('/api/user/phone', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { phoneNumber } = req.body;
      
      if (!phoneNumber) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      const user = await storage.updateUserPhone(req.user?.uid || '', phoneNumber);
      res.json(user);
    } catch (error) {
      console.error("Error updating phone number:", error);
      res.status(500).json({ message: "Failed to update phone number" });
    }
  });

  // Update user display name
  app.patch('/api/user/name', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { displayName } = req.body;
      
      if (!displayName) {
        return res.status(400).json({ message: "Display name is required" });
      }

      const user = await storage.updateUserName(req.user?.uid || '', displayName);
      res.json(user);
    } catch (error) {
      console.error("Error updating display name:", error);
      res.status(500).json({ message: "Failed to update display name" });
    }
  });

  // Geocoding and routing routes
  app.get('/api/geocode/search', async (req, res) => {
    try {
      const { q } = req.query;
      
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }

      const response = await fetch(
        `https://api.openrouteservice.org/geocode/search?api_key=${process.env.OPENROUTESERVICE_API_KEY}&text=${encodeURIComponent(q)}&size=5`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`OpenRouteService API error: ${response.status}`);
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error in geocode search:", error);
      res.status(500).json({ message: "Failed to search addresses" });
    }
  });

  app.post('/api/geocode/route', async (req, res) => {
    try {
      const { start, end } = req.body;
      
      if (!start || !end || !Array.isArray(start) || !Array.isArray(end)) {
        return res.status(400).json({ message: "Start and end coordinates are required" });
      }

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${process.env.OPENROUTESERVICE_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            coordinates: [start, end],
            format: 'geojson',
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`OpenRouteService API error: ${response.status}`);
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error calculating route:", error);
      res.status(500).json({ message: "Failed to calculate route" });
    }
  });

  // Venmo integration routes
  app.patch('/api/driver/venmo', verifyFirebaseToken, async (req: any, res) => {
    try {
      const userId = req.user.uid;
      const { venmoUsername, venmoQrCodeUrl } = req.body;
      
      const driver = await storage.getDriverByUserId(userId);
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      await db
        .update(drivers)
        .set({ 
          venmoUsername: venmoUsername || null,
          venmoQrCodeUrl: venmoQrCodeUrl || null,
          updatedAt: new Date()
        })
        .where(eq(drivers.id, driver.id));
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating Venmo info:", error);
      res.status(500).json({ message: "Failed to update Venmo information" });
    }
  });

  // Object storage routes for QR code uploads
  app.post("/api/objects/upload", verifyFirebaseToken, async (req: any, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ message: "Failed to get upload URL" });
    }
  });

  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error downloading object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
