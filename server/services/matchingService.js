// What recipient blood groups a DONOR can safely give whole blood/RBCs to.
const DONOR_TO_RECIPIENTS = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

// What donor blood groups a PATIENT (blood request) can safely receive from.
const RECIPIENT_TO_DONORS = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

const normalizeBloodGroup = (group) => String(group || '').trim().toUpperCase();

/**
 * Given a patient's/request's required blood group, return all compatible DONOR blood groups.
 * Example: 'O-' patient -> ['O-'] only; 'AB+' patient -> all 8 groups.
 */
export const getCompatibleDonorGroups = (recipientGroup) => {
  const normalized = normalizeBloodGroup(recipientGroup);
  return RECIPIENT_TO_DONORS[normalized] || (normalized ? [normalized] : []);
};

/**
 * Given a donor's blood group, return all RECIPIENT blood groups they can donate to.
 * Example: 'O-' donor -> all 8 groups; 'AB+' donor -> ['AB+'] only.
 */
export const getCompatibleRecipientGroups = (donorGroup) => {
  const normalized = normalizeBloodGroup(donorGroup);
  return DONOR_TO_RECIPIENTS[normalized] || (normalized ? [normalized] : []);
};

// Kept for backwards compatibility: defaults to patient-request -> compatible donor groups.
export const getCompatibleBloodGroups = (requestedBloodGroup) => {
  return getCompatibleDonorGroups(requestedBloodGroup);
};

// Calculate Haversine distance between hospital and donor coordinates in kilometers.
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const aLat = Number(lat1);
  const aLon = Number(lon1);
  const bLat = Number(lat2);
  const bLon = Number(lon2);

  if (
    lat1 === null || lat1 === undefined || lat1 === '' ||
    lon1 === null || lon1 === undefined || lon1 === '' ||
    lat2 === null || lat2 === undefined || lat2 === '' ||
    lon2 === null || lon2 === undefined || lon2 === '' ||
    Number.isNaN(aLat) || Number.isNaN(aLon) || Number.isNaN(bLat) || Number.isNaN(bLon)
  ) {
    return Infinity;
  }

  const R = 6371; // Radius of the Earth in km
  const dLat = (bLat - aLat) * (Math.PI / 180);
  const dLon = (bLon - aLon) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(aLat * (Math.PI / 180)) *
      Math.cos(bLat * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};