/**
 * Application Constants
 * ----------------------
 * All business logic thresholds, limits, and configuration values.
 * Centralizing these makes the codebase easy to tune without hunting through services.
 */

// ==================== GPS VALIDATION ====================

export const GPS = {
  MAX_PROXIMITY_METERS: 150,        // User must be within 150m of POI
  MAX_SPEED_KMH: 150,               // Reject if speed exceeds 150 km/h
  TELEPORT_DISTANCE_KM: 20,         // Reject if user jumps >20km
  TELEPORT_WINDOW_MINUTES: 5,       // ...within a 5-minute window
  EARTH_RADIUS_KM: 6371,            // Earth's mean radius for Haversine
};

// ==================== TRIP VALIDATION ====================

export const TRIP = {
  MIN_DISTANCE_KM: 15,              // Trip must cover at least 15km
  MIN_DURATION_HOURS: 2,            // Trip must last at least 2 hours
  MIN_UNIQUE_POIS: 3,               // Must visit at least 3 unique POIs
  MIN_POI_STAY_MINUTES: 5,          // Must stay at each POI for at least 5 minutes
};

// ==================== REWARD SYSTEM ====================

export const REWARDS = {
  BASE_POINTS: 50,                   // Base multiplier: points = 50 * log(distance)
  MAX_REWARDS_PER_DAY: 1,           // Max 1 trip reward claim per 24 hours
  MAX_POINTS_PER_DAY: 200,          // Daily points cap
  MAX_POINTS_PER_MONTH: 1000,       // Monthly points cap
};

// ==================== LEVELING SYSTEM ====================

export const LEVELS = [
  { name: "Rookie",       min: 0,    max: 200  },
  { name: "Explorer",     min: 200,  max: 500  },
  { name: "Adventurer",   min: 500,  max: 1000 },
  { name: "Pro Traveler", min: 1000, max: 2000 },
  { name: "Legend",       min: 2000, max: Infinity },
];

// ==================== COUPON SYSTEM ====================

// at = points needed to unlock, cost = points spent
export const COUPON_STORE = [
  { at: 100,  cost: 80,   code: 'TRAIL10',   discount: '10% OFF',   brand: 'MakeMyTrip',       icon: '✈️',  color: '#3b82f6',  desc: 'Flights' },
  { at: 150,  cost: 120,  code: 'FOOD15',    discount: '15% OFF',   brand: 'Zomato',           icon: '🍔',  color: '#ef4444',  desc: 'Food' },
  { at: 250,  cost: 200,  code: 'HIDDEN25',  discount: '25% OFF',   brand: 'Goibibo',          icon: '🏨',  color: '#f59e0b',  desc: 'Hotels' },

  { at: 350,  cost: 280,  code: 'CAFE35',    discount: '₹350 OFF',  brand: 'Starbucks',        icon: '☕',  color: '#059669',  desc: 'Drinks' },
  { at: 400,  cost: 350,  code: 'EXPLORE40', discount: '₹400 OFF',  brand: 'IRCTC',            icon: '🚂',  color: '#6366f1',  desc: 'Train tickets' },
  { at: 500,  cost: 420,  code: 'SHOP50',    discount: '₹500 OFF',  brand: 'Amazon',           icon: '📦',  color: '#f97316',  desc: 'Shopping' },

  { at: 600,  cost: 500,  code: 'WANDER50',  discount: '50% OFF',   brand: 'Zostel',           icon: '🏕️',  color: '#8b5cf6',  desc: 'Hostels' },
  { at: 800,  cost: 700,  code: 'EPIC80',    discount: '₹800 OFF',  brand: 'Cleartrip',        icon: '🛫',  color: '#ec4899',  desc: 'Flights' },
  { at: 1000, cost: 900,  code: 'LEGEND',    discount: '₹1500 OFF', brand: 'Booking.com',      icon: '🌍',  color: '#0ea5e9',  desc: 'Hotels' }
];

// ==================== PHOTO CHALLENGE ====================

export const PHOTO_CHALLENGE = {
  MIN_LANDMARK_MATCH_SCORE: 30,      // Landmark match must be >30 out of 100
  MIN_LIVENESS_SCORE: 30,            // Liveness check must be >30 out of 100

  // Point values per challenge difficulty
  POINTS: {
    tajmahal: 150,
    goldentemple: 150,
    mysorepalace: 140,
    hawamahal: 130,
    gateway: 120,
    indiagate: 100,
    banasthali: 50,
  },

  // Human-readable names for AI prompts
  LANDMARK_NAMES: {
    tajmahal: "Taj Mahal in Agra",
    indiagate: "India Gate in New Delhi",
    gateway: "Gateway of India in Mumbai",
    hawamahal: "Hawa Mahal in Jaipur",
    mysorepalace: "Mysore Palace in Mysore",
    goldentemple: "Golden Temple in Amritsar",
    banasthali: "Banasthali Vidyapeeth",
  },

  // The campus demo challenge: skips the GPS check and can be reset
  DEMO_ID: "banasthali",

  // Photos the AI compares against (same as the cards in photo-challenge.html)
  REFERENCE_IMAGES: {
    tajmahal: "https://images.unsplash.com/photo-1564507592333-c60657eea523?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    indiagate: "https://images.unsplash.com/photo-1587474260584-136574528ed5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    gateway: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    hawamahal: "https://images.unsplash.com/photo-1650530777057-3a7dbc24bf6c?q=80&w=800&auto=format&fit=crop",
    mysorepalace: "https://images.unsplash.com/photo-1657856855186-7cf4909a4f78?q=80&w=800&auto=format&fit=crop",
    goldentemple: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    banasthali: "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775064941/1745305541phprIGj4O_of7l0b.jpg",
  },

  // Campus photos accepted as gallery uploads in the demo challenge
  DEMO_KNOWN_IMAGES: [
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775064941/1745305541phprIGj4O_of7l0b.jpg",
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775064937/images_2_dh0doy.jpg",
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775060755/20260401_183530_suqqw8.jpg",
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775060742/20260401_183524_nqzerg.jpg",
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775060734/20260401_183522_cog6c6.jpg",
    "https://res.cloudinary.com/ducxtcvgw/image/upload/v1775060703/20260401_183528_nxrt8c.jpg",
  ],

  PARTIAL_MATCH_POINTS: 30,          // Points for match without liveness
};

// ==================== CHATBOT ====================

export const CHATBOT = {
  MAX_HISTORY_LENGTH: 20,            // Keep last 20 messages to prevent token overflow
  MAX_TOKENS: 1024,                   // Max response tokens
  TEMPERATURE: 0.7,                  // Creativity setting
};

// ==================== ITINERARY ====================

export const ITINERARY = {
  MIN_BUDGET: 1000,
  MAX_BUDGET: 100000,
  MAX_TOKENS: 5000,                  // Max tokens for itinerary generation
  TEMPERATURE: 0.7,
};
