import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertDriverSchema, insertRideRequestSchema, drivers, users, driverSchedules, rideRequests } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";


export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit auth
  await setupAuth(app);

  // Auth endpoint to get current user
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  });

  // Driver routes
  app.get('/api/driver/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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

  app.post('/api/driver/create', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      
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

  app.patch('/api/driver/availability', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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

  app.get('/api/driver/schedules', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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

  app.post('/api/driver/schedules', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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
  app.get('/api/saved-drivers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      console.log(`Fetching saved drivers for user: ${userId}`);
      const savedDrivers = await storage.getSavedDrivers(userId);
      console.log(`Found ${savedDrivers.length} saved drivers for user ${userId}`);
      res.json(savedDrivers);
    } catch (error) {
      console.error("Error fetching saved drivers:", error);
      res.status(500).json({ message: "Failed to fetch saved drivers" });
    }
  });

  app.post('/api/saved-drivers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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
      const existingSaved = await storage.getSavedDrivers(userId);
      const alreadySaved = existingSaved.some(saved => saved.driverId === driver.id);
      
      if (alreadySaved) {
        return res.status(400).json({ message: "Driver already added to your list" });
      }

      const savedDriver = await storage.saveDriver({
        riderId: userId,
        driverId: driver.id,
      });
      
      res.json(savedDriver);
    } catch (error) {
      console.error("Error saving driver:", error);
      res.status(500).json({ message: "Failed to save driver" });
    }
  });

  app.delete('/api/saved-drivers/:driverId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      await storage.removeSavedDriver(userId, req.params.driverId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing saved driver:", error);
      res.status(500).json({ message: "Failed to remove saved driver" });
    }
  });

  app.get('/api/driver/requests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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
  app.post('/api/drivers/check-availability', isAuthenticated, async (req: any, res) => {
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
  app.post('/api/rides/request', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      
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

  app.get('/api/rides/my-requests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const requests = await storage.getRideRequestsByRiderId(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching ride requests:", error);
      res.status(500).json({ message: "Failed to fetch ride requests" });
    }
  });

  app.patch('/api/rides/:requestId/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const { requestId } = req.params;
      const { status } = req.body;
      
      const validStatuses = ['pending', 'accepted', 'declined', 'on_my_way', 'in_progress', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      // Special validation for 'in_progress' status - only one active ride allowed per driver
      if (status === 'in_progress') {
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

  app.get('/api/rides/:requestId', isAuthenticated, async (req: any, res) => {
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
  app.get('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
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
  app.patch('/api/user/phone', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const { phoneNumber } = req.body;
      
      if (!phoneNumber) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      const user = await storage.updateUserPhone(userId, phoneNumber);
      res.json(user);
    } catch (error) {
      console.error("Error updating phone number:", error);
      res.status(500).json({ message: "Failed to update phone number" });
    }
  });

  // Update user display name
  app.patch('/api/user/name', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const { displayName } = req.body;
      
      if (!displayName) {
        return res.status(400).json({ message: "Display name is required" });
      }

      const user = await storage.updateUserName(userId, displayName);
      res.json(user);
    } catch (error) {
      console.error("Error updating display name:", error);
      res.status(500).json({ message: "Failed to update display name" });
    }
  });

  // Venmo integration routes
  app.patch('/api/driver/venmo', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const { venmoUsername } = req.body;
      
      const driver = await storage.getDriverByUserId(userId);
      if (!driver) {
        return res.status(404).json({ message: "Driver profile not found" });
      }
      
      await db
        .update(drivers)
        .set({ 
          venmoUsername: venmoUsername || null,
          updatedAt: new Date()
        })
        .where(eq(drivers.id, driver.id));
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating Venmo info:", error);
      res.status(500).json({ message: "Failed to update Venmo information" });
    }
  });



  const httpServer = createServer(app);
  return httpServer;
}
