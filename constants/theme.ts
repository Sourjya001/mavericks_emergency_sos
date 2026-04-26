// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Design System Tokens
// Dark theme optimized for emergency/stress situations: high contrast, clear
// ─────────────────────────────────────────────────────────────────────────────

export const Colors = {
  // Backgrounds
  bg: {
    primary: '#0a0a0f',
    secondary: '#12121a',
    card: '#1a1a2e',
    overlay: 'rgba(10, 10, 15, 0.9)',
    glass: 'rgba(255, 255, 255, 0.05)',
  },

  // Brand / Emergency
  sos: {
    red: '#FF2D55',
    redDark: '#C0003D',
    redGlow: 'rgba(255, 45, 85, 0.35)',
    redPulse: 'rgba(255, 45, 85, 0.15)',
  },

  // Status
  status: {
    online: '#34C759',
    offline: '#FF9500',
    danger: '#FF2D55',
    safe: '#30D158',
    warning: '#FFD60A',
  },

  // Text
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255,255,255,0.7)',
    muted: 'rgba(255,255,255,0.4)',
    danger: '#FF2D55',
  },

  // Border & Dividers
  border: {
    default: 'rgba(255,255,255,0.08)',
    active: 'rgba(255, 45, 85, 0.5)',
    glow: 'rgba(255, 45, 85, 0.3)',
  },

  // Gradient stops
  gradient: {
    sos: ['#FF2D55', '#C0003D'],
    bg: ['#0a0a0f', '#12121a'],
    card: ['#1a1a2e', '#16213e'],
    safe: ['#34C759', '#248A3D'],
    responder: ['#0A84FF', '#005AC1'],
  },

  // Map
  map: {
    victim: '#FF2D55',
    responder: '#0A84FF',
    heatHigh: 'rgba(255, 45, 85, 0.8)',
    heatMed: 'rgba(255, 149, 0, 0.5)',
    heatLow: 'rgba(255, 214, 10, 0.3)',
  },

  // Tab bar
  tab: {
    active: '#FF2D55',
    inactive: 'rgba(255,255,255,0.35)',
    bg: '#0f0f1a',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },
  size: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 22,
    xxl: 28,
    hero: 40,
  },
};

export const Shadow = {
  sos: {
    shadowColor: '#FF2D55',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 20,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
};
