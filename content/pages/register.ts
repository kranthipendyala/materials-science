// ============================================================
// REGISTRATION CONTENT
// Edit this file to customize registration page details.
// ============================================================

export const registerContent = {
  /** Registration pricing table */
  pricingTable: {
    earlyBirdDeadline: "Before March 13, 2027",
    midTermDeadline: "Before March 12, 2027",
    onSpotDeadline: "On/Before June 22, 2027",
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
    { value: "13-03-2027", label: "13th March 2027" },
    { value: "14-03-2027", label: "14th March 2027" },
    { value: "15-03-2027", label: "15th March 2027" },
    { value: "16-03-2027", label: "16th March 2027" },
    { value: "17-03-2027", label: "17th March 2027" },
  ],

  /** Check-out date options */
  checkoutDates: [
    { value: "15-03-2027", label: "15th March 2027" },
    { value: "16-03-2027", label: "16th March 2027" },
    { value: "17-03-2027", label: "17th March 2027" },
    { value: "18-03-2027", label: "18th March 2027" },
    { value: "19-03-2027", label: "19th March 2027" },
  ],

  /** Accompanying person price */
  accompanyingPrice: 200,

  /** Transfer deadline for cancellation policy */
  transferDeadline: "March 18, 2027",
} as const;
