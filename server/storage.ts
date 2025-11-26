import {
  users,
  drivers,
  driverSchedules,
  rideRequests,
  savedDrivers,
  type User,
  type UpsertUser,
  type Driver,
  type InsertDriver,
  type DriverSchedule,
  type InsertDriverSchedule,
  type RideRequest,
  type InsertRideRequest,
  type SavedDriver,
  type InsertSavedDriver,
  type DriverWithUser,
  type RideRequestWithDetails,
  type SavedDriverWithDetails,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, or } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserPhone(userId: string, phoneNumber: string): Promise<User | undefined>;
  updateUserName(userId: string, displayName: string): Promise<User | undefined>;
  
  // Driver operations
  getDriverByUserId(userId: string): Promise<DriverWithUser | undefined>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriverAvailability(driverId: string, isAvailable: boolean): Promise<void>;
  getDriverByCode(driverCode: string): Promise<DriverWithUser | undefined>;
  generateDriverCode(): Promise<string>;
  
  // Driver schedule operations
  getDriverSchedules(driverId: string): Promise<DriverSchedule[]>;
  upsertDriverSchedule(schedule: InsertDriverSchedule): Promise<DriverSchedule>;
  deleteDriverSchedule(scheduleId: string): Promise<void>;
  updateDriverSchedules(driverId: string, schedules: any[]): Promise<void>;
  
  // Ride request operations
  createRideRequest(request: InsertRideRequest): Promise<RideRequest>;
  getRideRequestsByDriverId(driverId: string): Promise<RideRequestWithDetails[]>;
  getRideRequestsByRiderId(riderId: string): Promise<RideRequestWithDetails[]>;
  updateRideRequestStatus(requestId: string, status: string): Promise<RideRequest>;
  getRideRequest(requestId: string): Promise<RideRequestWithDetails | undefined>;

  // Saved driver operations
  saveDriver(savedDriver: InsertSavedDriver): Promise<SavedDriver>;
  removeSavedDriver(riderId: string, driverId: string): Promise<void>;
  getSavedDrivers(riderId: string): Promise<SavedDriverWithDetails[]>;

  // Schedule validation
  isDriverAvailableAtTime(driverId: string, requestedDate: string, requestedTime: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      const [user] = await db
        .insert(users)
        .values(userData)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email: userData.email,
            displayName: userData.displayName,
            photoUrl: userData.photoUrl,
            updatedAt: new Date(),
          },
        })
        .returning();
      return user;
    } catch (error: any) {
      // If there's still a unique constraint error on email, try to find existing user
      if (error.code === '23505' && error.constraint === 'users_email_unique') {
        const existingUser = await db.select().from(users).where(eq(users.email, userData.email!)).limit(1);
        if (existingUser.length > 0) {
          // Update the existing user
          const [updatedUser] = await db
            .update(users)
            .set({
              displayName: userData.displayName,
              photoUrl: userData.photoUrl,
              updatedAt: new Date(),
            })
            .where(eq(users.email, userData.email!))
            .returning();
          return updatedUser;
        }
      }
      throw error;
    }
  }

  // Driver operations
  async getDriverByUserId(userId: string): Promise<DriverWithUser | undefined> {
    const result = await db
      .select()
      .from(drivers)
      .innerJoin(users, eq(drivers.userId, users.id))
      .where(eq(drivers.userId, userId));
    
    if (result.length === 0) return undefined;
    
    return {
      ...result[0].drivers,
      user: result[0].users,
    };
  }

  async createDriver(driver: InsertDriver): Promise<Driver> {
    const [newDriver] = await db
      .insert(drivers)
      .values(driver)
      .returning();
    return newDriver;
  }

  async updateDriverAvailability(driverId: string, isAvailable: boolean): Promise<void> {
    await db
      .update(drivers)
      .set({ 
        isManuallyAvailable: isAvailable,
        updatedAt: new Date(),
      })
      .where(eq(drivers.id, driverId));
  }

  async getDriverByCode(driverCode: string): Promise<DriverWithUser | undefined> {
    const result = await db
      .select()
      .from(drivers)
      .innerJoin(users, eq(drivers.userId, users.id))
      .where(eq(drivers.driverCode, driverCode));
    
    if (result.length === 0) return undefined;
    
    return {
      ...result[0].drivers,
      user: result[0].users,
    };
  }

  async generateDriverCode(): Promise<string> {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code: string;
    let isUnique = false;
    
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += characters.charAt(Math.floor(Math.random() * characters.length));
      }
      
      const existing = await db
        .select()
        .from(drivers)
        .where(eq(drivers.driverCode, code));
      
      isUnique = existing.length === 0;
    } while (!isUnique);
    
    return code;
  }

  // Driver schedule operations
  async getDriverSchedules(driverId: string): Promise<DriverSchedule[]> {
    return await db
      .select()
      .from(driverSchedules)
      .where(and(
        eq(driverSchedules.driverId, driverId),
        eq(driverSchedules.isActive, true)
      ));
  }

  async upsertDriverSchedule(schedule: InsertDriverSchedule): Promise<DriverSchedule> {
    const existing = await db
      .select()
      .from(driverSchedules)
      .where(and(
        eq(driverSchedules.driverId, schedule.driverId),
        eq(driverSchedules.dayOfWeek, schedule.dayOfWeek)
      ));

    if (existing.length > 0) {
      const [updated] = await db
        .update(driverSchedules)
        .set({
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          isActive: schedule.isActive,
        })
        .where(eq(driverSchedules.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [newSchedule] = await db
        .insert(driverSchedules)
        .values(schedule)
        .returning();
      return newSchedule;
    }
  }

  async deleteDriverSchedule(scheduleId: string): Promise<void> {
    await db
      .update(driverSchedules)
      .set({ isActive: false })
      .where(eq(driverSchedules.id, scheduleId));
  }

  async updateDriverSchedules(driverId: string, schedules: any[]): Promise<void> {
    // Delete existing schedules for this driver
    await db
      .delete(driverSchedules)
      .where(eq(driverSchedules.driverId, driverId));

    // Insert new schedules (including inactive ones to preserve complete week data)
    const scheduleData = schedules.map(schedule => ({
      driverId,
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      isActive: Boolean(schedule.isActive), // Ensure boolean type
    }));

    if (scheduleData.length > 0) {
      await db
        .insert(driverSchedules)
        .values(scheduleData);
    }
  }

  // Ride request operations
  async createRideRequest(request: InsertRideRequest): Promise<RideRequest> {
    const [newRequest] = await db
      .insert(rideRequests)
      .values(request)
      .returning();
    return newRequest;
  }

  async getRideRequestsByDriverId(driverId: string): Promise<RideRequestWithDetails[]> {
    // First get the requests with rider info
    const requests = await db
      .select({
        rideRequest: rideRequests,
        rider: users,
      })
      .from(rideRequests)
      .innerJoin(users, eq(rideRequests.riderId, users.id))
      .where(eq(rideRequests.driverId, driverId))
      .orderBy(desc(rideRequests.createdAt));

    // Then get driver info separately
    const driverInfo = await db
      .select({
        driver: drivers,
        user: users,
      })
      .from(drivers)
      .innerJoin(users, eq(drivers.userId, users.id))
      .where(eq(drivers.id, driverId))
      .limit(1);

    const driverWithUser = driverInfo[0] ? {
      ...driverInfo[0].driver,
      user: driverInfo[0].user,
    } : null;

    return requests.map(row => ({
      ...row.rideRequest,
      rider: row.rider,
      driver: driverWithUser!,
    })).filter(request => request.driver); // Filter out requests where driver is null
  }

  async getRideRequestsByRiderId(riderId: string): Promise<RideRequestWithDetails[]> {
    // Get requests with driver info
    const requests = await db
      .select({
        rideRequest: rideRequests,
        driver: drivers,
      })
      .from(rideRequests)
      .innerJoin(drivers, eq(rideRequests.driverId, drivers.id))
      .where(eq(rideRequests.riderId, riderId))
      .orderBy(desc(rideRequests.createdAt));

    // Get rider and driver user info separately
    const riderInfo = await db
      .select()
      .from(users)
      .where(eq(users.id, riderId))
      .limit(1);

    const rider = riderInfo[0];

    // Get driver user info for each request
    const results = await Promise.all(
      requests.map(async (row) => {
        const driverUserInfo = await db
          .select()
          .from(users)
          .where(eq(users.id, row.driver.userId))
          .limit(1);

        return {
          ...row.rideRequest,
          rider,
          driver: {
            ...row.driver,
            user: driverUserInfo[0],
          },
        };
      })
    );

    return results;
  }

  async updateRideRequestStatus(requestId: string, status: string): Promise<RideRequest> {
    const [updated] = await db
      .update(rideRequests)
      .set({ 
        status,
        updatedAt: new Date(),
      })
      .where(eq(rideRequests.id, requestId))
      .returning();
    return updated;
  }

  // Saved driver operations
  async saveDriver(savedDriver: InsertSavedDriver): Promise<SavedDriver> {
    const [newSaved] = await db
      .insert(savedDrivers)
      .values(savedDriver)
      .returning();
    return newSaved;
  }

  async removeSavedDriver(riderId: string, driverId: string): Promise<void> {
    await db
      .delete(savedDrivers)
      .where(and(
        eq(savedDrivers.riderId, riderId),
        eq(savedDrivers.driverId, driverId)
      ));
  }

  async getSavedDrivers(riderId: string): Promise<SavedDriverWithDetails[]> {
    const results = await db
      .select({
        savedDriver: savedDrivers,
        driver: drivers,
        user: users,
      })
      .from(savedDrivers)
      .innerJoin(drivers, eq(savedDrivers.driverId, drivers.id))
      .innerJoin(users, eq(drivers.userId, users.id))
      .where(eq(savedDrivers.riderId, riderId));

    return results.map(row => ({
      ...row.savedDriver,
      driver: {
        ...row.driver,
        user: row.user,
      },
    }));
  }

  async getRideRequest(requestId: string): Promise<RideRequestWithDetails | undefined> {
    const result = await db
      .select()
      .from(rideRequests)
      .innerJoin(users, eq(rideRequests.riderId, users.id))
      .innerJoin(drivers, eq(rideRequests.driverId, drivers.id))
      .innerJoin(users as any, eq(drivers.userId, users.id))
      .where(eq(rideRequests.id, requestId));

    if (result.length === 0) return undefined;

    const row = result[0];
    return {
      ...row.ride_requests,
      rider: row.users,
      driver: {
        ...row.drivers,
        user: row.users,
      },
    };
  }

  async updateUserPhone(userId: string, phoneNumber: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ phoneNumber, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserName(userId: string, displayName: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ displayName, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Driver schedule validation
  async isDriverAvailableAtTime(driverId: string, requestedDate: string, requestedTime: string): Promise<boolean> {
    // Parse the requested date to get day of week (0-6, Sunday-Saturday)
    const date = new Date(requestedDate);
    const dayOfWeek = date.getDay();
    
    // Get driver schedules for the requested day
    const schedules = await db
      .select()
      .from(driverSchedules)
      .where(and(
        eq(driverSchedules.driverId, driverId),
        eq(driverSchedules.dayOfWeek, dayOfWeek),
        eq(driverSchedules.isActive, true)
      ));
    
    // If no schedules found for this day, driver is not available
    if (schedules.length === 0) {
      return false;
    }
    
    // Check if requested time falls within any of the driver's schedule slots
    for (const schedule of schedules) {
      if (this.isTimeInRange(requestedTime, schedule.startTime, schedule.endTime)) {
        return true;
      }
    }
    
    return false;
  }

  // Helper function to check if a time falls within a range
  private isTimeInRange(time: string, startTime: string, endTime: string): boolean {
    const timeMinutes = this.timeToMinutes(time);
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);
    
    // Handle cases where end time is past midnight (e.g., 22:00 to 02:00)
    if (endMinutes <= startMinutes) {
      // Time range crosses midnight
      return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
    } else {
      // Normal time range within same day
      return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
    }
  }

  // Helper function to convert HH:MM to minutes since midnight
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }
}

export const storage = new DatabaseStorage();
