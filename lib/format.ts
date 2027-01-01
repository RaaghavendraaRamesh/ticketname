const TIME_ZONE = "Asia/Kuala_Lumpur";

const money = new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" });
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: TIME_ZONE });
  return (iso: string) => formatter.format(new Date(iso));
};

export const rm = (sen: number) => money.format(sen / 100);
export const longDate = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDate = format({ weekday: "short", day: "numeric", month: "short" });
export const time = format({ hour: "numeric", minute: "2-digit", hour12: true });
export const timeWithSeconds = format({ hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true });
export const count = (n: number) => n.toLocaleString("en-MY");
export const groupCode = (code: string) => code.match(/.{1,4}/g)!.join(" ");

// Null for events without numbered seats.
export const seatLabel = (seat: { section: string | null; seat_row: number | null; seat_number: number | null } | null) =>
  seat?.section ? `Section ${seat.section}, Row ${seat.seat_row}, Seat ${seat.seat_number}` : null;

// Same rounding as private.create_order(), which sets the amount actually charged.
export const serviceFee = (sen: number) => Math.floor((sen * 5 + 50) / 100);

// <input type="datetime-local"> values are Malaysia time. Malaysia has no daylight saving.
export const toDateInput = (iso: string) =>
  new Date(iso).toLocaleString("sv-SE", { timeZone: TIME_ZONE }).slice(0, 16).replace(" ", "T");
export const fromDateInput = (value: string) => `${value}:00+08:00`;
