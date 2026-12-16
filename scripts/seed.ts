import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { pool } from "../lib/db";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function seed() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [usernameColumn] = await connection.execute<import("mysql2").RowDataPacket[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='username'`,
    );
    if (!usernameColumn.length) {
      await connection.execute("ALTER TABLE users ADD COLUMN username VARCHAR(60) NULL AFTER name");
    }
    const [usernameIndex] = await connection.execute<import("mysql2").RowDataPacket[]>(
      `SELECT INDEX_NAME FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND INDEX_NAME='uq_users_username'`,
    );
    if (!usernameIndex.length) {
      await connection.execute("ALTER TABLE users ADD UNIQUE KEY uq_users_username (username)");
    }

    const types = [
      ["Deluxe Room", "Warm and intimate, with modern comforts.", 2, 1800000, JSON.stringify(["King bed", "Rain shower", "Wi-Fi", "Breakfast"])],
      ["Executive Suite", "A spacious suite with an elegant living area.", 3, 2800000, JSON.stringify(["Separate lounge", "Bathtub", "Lounge access"])],
      ["Presidential Suite", "Our most expansive and private residence.", 4, 4500000, JSON.stringify(["Dining room", "Butler service", "Airport transfer"])],
    ] as const;
    for (const [name, description, capacity, price, amenities] of types) {
      await connection.execute(
        `INSERT INTO room_types (name, description, capacity, base_price, amenities)
         VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE description=VALUES(description), capacity=VALUES(capacity), base_price=VALUES(base_price), amenities=VALUES(amenities)`,
        [name, description, capacity, price, amenities],
      );
    }

    const [typeRows] = await connection.execute<(import("mysql2").RowDataPacket & { id: number; name: string })[]>("SELECT id, name FROM room_types");
    const typeIds = new Map(typeRows.map((row) => [row.name, row.id]));
    const rooms = [
      ["101", "Deluxe Room", 1800000, 2, "Classic garden-facing room.", "1631049307264-da0ec9d70304"],
      ["201", "Executive Suite", 2800000, 3, "Suite with a separate living area.", "1590490360182-c33d57733427"],
      ["301", "Presidential Suite", 4500000, 4, "A private residence with generous space.", "1582719478250-c89cae4dc85b"],
    ] as const;
    for (const [number, type, price, capacity, description, image] of rooms) {
      const typeId = typeIds.get(type);
      if (typeId === undefined) throw new Error(`Room type "${type}" was not created.`);
      await connection.execute(
        `INSERT INTO rooms (room_number, room_type_id, price_per_night, capacity, description, amenities, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE room_type_id=VALUES(room_type_id), price_per_night=VALUES(price_per_night), capacity=VALUES(capacity), description=VALUES(description), amenities=VALUES(amenities), image_url=VALUES(image_url)`,
        [number, typeId, price, capacity, description, JSON.stringify([]), `/images/unsplash-${image}.jpg`],
      );
    }

    for (const [name, username, password, email, role] of [
      ["Carel Manager", "manager123", "manager123", "manager@carelstone.local", "manager"],
      ["Carel Front Desk", "staf123", "staf123", "staff@carelstone.local", "staff"],
      ["Carel Administrator", "admin123", "admin123", "admin@carelstone.local", "admin"],
    ] as const) {
      const passwordHash = await bcrypt.hash(password, 12);
      await connection.execute(
        `INSERT INTO users (name, username, email, password_hash, role)
         VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), username=VALUES(username), password_hash=VALUES(password_hash), role=VALUES(role), is_active=TRUE`,
        [name, username, email, passwordHash, role],
      );
    }
    await connection.commit();
    console.log("Seed complete. Demo accounts: manager123, staf123, admin123.");
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
