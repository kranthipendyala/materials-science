// ============================================================
// REGISTRATION CONTENT
// Edit this file to customize registration page details.
// ============================================================

export const registerContent = {
  /** Registration pricing table */
  pricingTable: {
    earlyBirdDeadline: "Before March 17, 2026",
    midTermDeadline: "Before March 16, 2026",
    onSpotDeadline: "On/Before June 22, 2026",
    types: [
      { id: "presenter_inperson", label: "Presenter (In-Person)", prices: ["$739", "$839", "$939"] },
      { id: "presenter_virtual", label: "Presenter (Virtual)", prices: ["$439", "$539", "$639"] },
      { id: "listener_inperson", label: "Listener (In-Person)", prices: ["$839", "$939", "$1039"] },
      { id: "listener_virtual", label: "Listener (Virtual)", prices: ["$539", "$639", "$739"] },
    ],
  },

  /** Accommodation pricing */
  accommodation: [
    { value: "single", label: "Single Occupancy - $250", price: 250 },
    { value: "double", label: "Double Occupancy - $280", price: 280 },
    { value: "triple", label: "Triple Occupancy - $330", price: 330 },
  ],

  /** Check-in date options */
  checkinDates: [
    { value: "20-06-2026", label: "20th June 2026" },
    { value: "21-06-2026", label: "21st June 2026" },
    { value: "22-06-2026", label: "22nd June 2026" },
    { value: "23-06-2026", label: "23rd June 2026" },
    { value: "24-06-2026", label: "24th June 2026" },
  ],

  /** Check-out date options */
  checkoutDates: [
    { value: "22-06-2026", label: "22nd June 2026" },
    { value: "23-06-2026", label: "23rd June 2026" },
    { value: "24-06-2026", label: "24th June 2026" },
    { value: "25-06-2026", label: "25th June 2026" },
    { value: "26-06-2026", label: "26th June 2026" },
  ],

  /** Accompanying person price */
  accompanyingPrice: 200,

  /** Transfer deadline for cancellation policy */
  transferDeadline: "June 22, 2026",
} as const;
