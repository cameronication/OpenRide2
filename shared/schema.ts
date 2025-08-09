import { sql } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  timestamp, 
  jsonb, 
  index, 
  boolean, 
  integer 
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table - mandatory for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - for Firebase Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(), // Firebase UID
  email: varchar("email").unique(),
  displayName: varchar("display_name"),
  photoUrl: varchar("photo_url"),
  phoneNumber: varchar("phone_number"), // Required for calling functionality
  firebaseUid: varchar("firebase_uid"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Driver profiles
export const drivers = pgTable("drivers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  driverCode: varchar("driver_code", { length: 8 }).notNull().unique(),
  isManuallyAvailable: boolean("is_manually_available").default(true),
  venmoUsername: varchar("venmo_username"),
  venmoQrCodeUrl: varchar("venmo_qr_code_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Driver availability schedules
export const driverSchedules = pgTable("driver_schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  driverId: varchar("driver_id").notNull().references(() => drivers.id),
  dayOfWeek: integer("day_of_week").notNull(), // 0-6 (Sunday-Saturday)
  startTime: varchar("start_time").notNull(), // HH:MM format
  endTime: varchar("end_time").notNull(), // HH:MM format
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Saved drivers for riders
export const savedDrivers = pgTable("saved_drivers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  riderId: varchar("rider_id").notNull().references(() => users.id),
  driverId: varchar("driver_id").notNull().references(() => drivers.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Ensure a rider can't save the same driver twice
  index("unique_rider_driver").on(table.riderId, table.driverId),
]);

// Ride requests
export const rideRequests = pgTable("ride_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  riderId: varchar("rider_id").notNull().references(() => users.id),
  driverId: varchar("driver_id").notNull().references(() => drivers.id),
  pickupAddress: text("pickup_address").notNull(),
  dropoffAddress: text("dropoff_address").notNull(),
  requestedDate: varchar("requested_date").notNull(), // YYYY-MM-DD format
  requestedTime: varchar("requested_time").notNull(), // HH:MM format
  offeredPayment: varchar("offered_payment"), // Amount rider offers to pay (e.g., "$15", "20")
  status: varchar("status").notNull().default("pending"), // pending, accepted, declined, picked_up, in_progress, completed, cancelled
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const userRelations = relations(users, ({ one, many }) => ({
  driver: one(drivers, {
    fields: [users.id],
    references: [drivers.userId],
  }),
  rideRequestsAsRider: many(rideRequests, {
    relationName: "riderRequests"
  }),
  savedDrivers: many(savedDrivers),
}));

export const savedDriverRelations = relations(savedDrivers, ({ one }) => ({
  rider: one(users, {
    fields: [savedDrivers.riderId],
    references: [users.id],
  }),
  driver: one(drivers, {
    fields: [savedDrivers.driverId],
    references: [drivers.id],
  }),
}));

export const driverRelations = relations(drivers, ({ one, many }) => ({
  user: one(users, {
    fields: [drivers.userId],
    references: [users.id],
  }),
  schedules: many(driverSchedules),
  rideRequests: many(rideRequests),
}));

export const driverScheduleRelations = relations(driverSchedules, ({ one }) => ({
  driver: one(drivers, {
    fields: [driverSchedules.driverId],
    references: [drivers.id],
  }),
}));

export const rideRequestRelations = relations(rideRequests, ({ one }) => ({
  rider: one(users, {
    fields: [rideRequests.riderId],
    references: [users.id],
    relationName: "riderRequests"
  }),
  driver: one(drivers, {
    fields: [rideRequests.driverId],
    references: [drivers.id],
  }),
}));

// Insert schemas
export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDriverScheduleSchema = createInsertSchema(driverSchedules).omit({
  id: true,
  createdAt: true,
});

export const insertRideRequestSchema = createInsertSchema(rideRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  offeredPayment: z.string().optional(),
});

export const insertSavedDriverSchema = createInsertSchema(savedDrivers).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type DriverSchedule = typeof driverSchedules.$inferSelect;
export type InsertDriverSchedule = z.infer<typeof insertDriverScheduleSchema>;
export type RideRequest = typeof rideRequests.$inferSelect;
export type InsertRideRequest = z.infer<typeof insertRideRequestSchema>;
export type SavedDriver = typeof savedDrivers.$inferSelect;
export type InsertSavedDriver = z.infer<typeof insertSavedDriverSchema>;

// Extended types for API responses
export type DriverWithUser = Driver & { user: User };
export type RideRequestWithDetails = RideRequest & { 
  rider: User; 
  driver: DriverWithUser;
};
export type SavedDriverWithDetails = SavedDriver & {
  driver: DriverWithUser;
};
