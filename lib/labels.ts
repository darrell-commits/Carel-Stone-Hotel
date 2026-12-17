const roomTypes: Record<string, string> = {
  "Deluxe Room": "Kamar Deluxe",
  "Executive Suite": "Suite Eksekutif",
  "Presidential Suite": "Suite Presidensial",
};

const descriptions: Record<string, string> = {
  "Classic garden-facing room.": "Kamar klasik dengan pemandangan taman.",
  "Suite with a separate living area.": "Suite dengan ruang keluarga terpisah.",
  "A private residence with generous space.": "Suite privat dengan ruang yang lapang.",
  "Warm and intimate, with modern comforts.": "Hangat dan nyaman, dilengkapi fasilitas modern.",
};

const amenities: Record<string, string> = {
  "King bed": "Tempat tidur king",
  "Rain shower": "Shower pancuran hujan",
  "Wi-Fi": "Wi-Fi",
  Breakfast: "Sarapan",
  "Separate lounge": "Ruang keluarga terpisah",
  Bathtub: "Bathtub",
  "Lounge access": "Akses lounge",
  "Dining room": "Ruang makan",
  "Butler service": "Layanan butler",
  "Airport transfer": "Antar-jemput bandara",
};

const reservationStatuses: Record<string, string> = {
  pending_payment: "Menunggu pembayaran",
  confirmed: "Terkonfirmasi",
  checked_in: "Sudah check-in",
  checked_out: "Sudah check-out",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};

const paymentStatuses: Record<string, string> = {
  pending: "Menunggu pembayaran",
  paid: "Dibayar",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  refunded: "Dikembalikan",
};

export function roomTypeLabel(value: string) {
  return roomTypes[value] || value;
}

export function roomDescription(value: string | null | undefined) {
  return value ? descriptions[value] || value : "Kamar nyaman untuk masa inap yang menyenangkan.";
}

export function amenityLabel(value: string) {
  return amenities[value] || value;
}

export function reservationStatusLabel(value: string) {
  return reservationStatuses[value] || value.replaceAll("_", " ");
}

export function paymentStatusLabel(value: string) {
  return paymentStatuses[value] || value.replaceAll("_", " ");
}

export function serviceStatusLabel(value: string) {
  if (value === "Service requested") return "Layanan diminta";
  if (value === "Completed") return "Selesai";
  return value.replaceAll("_", " ");
}
