import "server-only";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";

export async function listOperationsReservations() {
  const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    `SELECT b.id, b.check_in, b.check_out, b.guests, b.total_amount, b.status, b.service_status, b.created_at,
            u.name AS guest_name, u.email AS guest_email, u.phone AS guest_phone, r.room_number, t.name AS room_type,
            p.status AS payment_status, p.provider, p.payment_type,
            COALESCE((SELECT SUM(paid.amount) FROM payments paid
              WHERE paid.reservation_id=b.id AND paid.status='paid'), 0) AS paid_amount,
            CASE WHEN b.check_in <= CURDATE() AND b.check_out > CURDATE() THEN 1 ELSE 0 END AS arrival_due,
            CASE WHEN b.status='confirmed'
              AND b.check_in <= CURDATE() AND b.check_out > CURDATE()
              AND COALESCE((SELECT SUM(paid.amount) FROM payments paid
                WHERE paid.reservation_id=b.id AND paid.status='paid'), 0) >= b.total_amount
              AND r.status='available' AND r.housekeeping_status='ready'
              THEN 1 ELSE 0 END AS can_check_in
     FROM reservations b JOIN users u ON u.id=b.user_id JOIN rooms r ON r.id=b.room_id
     JOIN room_types t ON t.id=r.room_type_id LEFT JOIN payments p ON p.id=(
       SELECT p2.id FROM payments p2 WHERE p2.reservation_id=b.id ORDER BY p2.id DESC LIMIT 1
     )
     ORDER BY b.created_at DESC`,
  );
  return rows;
}
