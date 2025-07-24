import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertDriverSchema, insertRideRequestSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Driver routes
  app.get('/api/driver/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
      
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
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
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

  app.get('/api/driver/requests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  // Ride request routes
  app.post('/api/rides/request', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const validationSchema = insertRideRequestSchema.extend({
        driverCode: z.string(),
      }).omit({ driverId: true });
      
      const { driverCode, ...requestData } = validationSchema.parse(req.body);
      
      // Find driver by code
      const driver = await storage.getDriverByCode(driverCode);
      if (!driver) {
        return res.status(404).json({ message: "Invalid driver code" });
      }
      
      const rideRequest = await storage.createRideRequest({
        ...requestData,
        riderId: userId,
        driverId: driver.id,
      });
      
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
      const userId = req.user.claims.sub;
      const requests = await storage.getRideRequestsByRiderId(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching ride requests:", error);
      res.status(500).json({ message: "Failed to fetch ride requests" });
    }
  });

  app.patch('/api/rides/:requestId/status', isAuthenticated, async (req: any, res) => {
    try {
      const { requestId } = req.params;
      const { status } = req.body;
      
      const validStatuses = ['pending', 'accepted', 'declined', 'picked_up', 'in_progress', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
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

  const httpServer = createServer(app);
  return httpServer;
}
