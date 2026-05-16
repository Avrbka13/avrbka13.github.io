// Mocked operator profile. In a real build this would come from an
// identity provider via a /me endpoint after sign-in.

export const currentUser = {
  id: "op-3142",
  name: "Alex Vrbka",
  email: "avrbka@umd.edu",
  role: "Flight Operator",
  clearance: "Tier II",
  callSign: "REVRB-01",
  // Initials are used by the avatar component when no photo is available.
  initials: "AV",
};

export function useCurrentUser() {
  return currentUser;
}
