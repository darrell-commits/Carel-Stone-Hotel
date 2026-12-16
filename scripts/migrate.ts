import dotenv from "dotenv";
import { pool } from "../lib/db";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function migrate() {
  try {
    const [columns] = await pool.execute<import("mysql2").RowDataPacket[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='rooms' AND COLUMN_NAME='housekeeping_status'`,
    );
    if (!columns.length) {
      await pool.query(
        `ALTER TABLE rooms
         ADD COLUMN housekeeping_status ENUM('ready', 'occupied', 'needs_cleaning', 'cleaning')
         NOT NULL DEFAULT 'ready' AFTER status`,
      );
    }

    const [paymentProviderColumns] = await pool.execute<import("mysql2").RowDataPacket[]>(
      `SELECT COLUMN_TYPE FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='payments' AND COLUMN_NAME='provider'`,
    );
    if (paymentProviderColumns.length && !String(paymentProviderColumns[0].COLUMN_TYPE).includes("'front_desk'")) {
      await pool.query(
        "ALTER TABLE payments MODIFY COLUMN provider ENUM('offline_demo', 'midtrans', 'front_desk') NOT NULL",
      );
    }

    const reservationColumns = [
      ["identity_verified_at", "DATETIME NULL"],
      ["identity_verified_by", "BIGINT UNSIGNED NULL"],
      ["checked_in_at", "DATETIME NULL"],
      ["checked_in_by", "BIGINT UNSIGNED NULL"],
      ["checked_out_at", "DATETIME NULL"],
      ["checked_out_by", "BIGINT UNSIGNED NULL"],
    ] as const;
    for (const [name, definition] of reservationColumns) {
      const [existing] = await pool.execute<import("mysql2").RowDataPacket[]>(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='reservations' AND COLUMN_NAME=?`,
        [name],
      );
      if (!existing.length) {
        await pool.query(`ALTER TABLE reservations ADD COLUMN ${name} ${definition}`);
      }
    }

    const reservationForeignKeys = [
      ["fk_reservations_identity_verified_by", "identity_verified_by"],
      ["fk_reservations_checked_in_by", "checked_in_by"],
      ["fk_reservations_checked_out_by", "checked_out_by"],
    ] as const;
    for (const [constraint, column] of reservationForeignKeys) {
      const [existing] = await pool.execute<import("mysql2").RowDataPacket[]>(
        `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
         WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='reservations'
         AND CONSTRAINT_TYPE='FOREIGN KEY' AND CONSTRAINT_NAME=?`,
        [constraint],
      );
      if (!existing.length) {
        await pool.query(
          `ALTER TABLE reservations ADD CONSTRAINT ${constraint}
           FOREIGN KEY (${column}) REFERENCES users(id)
           ON UPDATE CASCADE ON DELETE SET NULL`,
        );
      }
    }

    await pool.execute(
      `UPDATE rooms r SET housekeeping_status='occupied'
       WHERE EXISTS (
         SELECT 1 FROM reservations b WHERE b.room_id=r.id AND b.status='checked_in'
       )`,
    );
    console.log("Database migrations are up to date.");
  } finally {
    await pool.end();
  }
}

migrate().catch((error: unknown) => {
  console.error("Database migration failed:", error);
  process.exitCode = 1;
});
