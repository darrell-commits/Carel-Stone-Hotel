ALTER TABLE rooms
  ADD COLUMN housekeeping_status ENUM('ready', 'occupied', 'needs_cleaning', 'cleaning')
  NOT NULL DEFAULT 'ready' AFTER status;

UPDATE rooms r
SET housekeeping_status='occupied'
WHERE EXISTS (
  SELECT 1 FROM reservations b WHERE b.room_id=r.id AND b.status='checked_in'
);
