// Tweezy Design System - EXACT USER SPECIFICATIONS
// DO NOT CHANGE THESE COLORS

export const colors = {
  light: {
    // User's exact palette - DO NOT MODIFY
    primary: '#C9D8B6',        // Soft sage green
    primaryLight: '#E3EBD8',   // Lighter sage
    primaryDark: '#A8BD94',    // Darker sage

    background: '#F1ECC3',     // Warm cream - EXACT color from design brief
    surface: '#FFFFFF',         // Pure white for cards

    // Text colors
    textPrimary: '#515E63',    // Dark blue-gray - EXACT from design brief
    textSecondary: '#6B7378',
    textTertiary: '#9BA1A6',

    // Semantic
    success: '#51CF66',
    error: '#FF6B6B',

    // UI
    border: '#E8E8E8',
  },
  dark: {
    primary: '#C9D8B6',
    background: '#515E63',
    surface: '#3A4145',
    textPrimary: '#F1ECC3',
    textSecondary: '#C9D8B6',
  },
};

// Spacing - 8px base
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Typography - Clean and minimal
export const typography = {
  h1: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const },
  h2: { fontSize: 24, lineHeight: 32, fontWeight: '600' as const },
  h3: { fontSize: 18, lineHeight: 26, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
};

// Border radius - Soft and gentle
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

// Minimal shadows - Calm like Headspace
export const shadows = {
  sm: {
    shadowColor: '#515E63',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#515E63',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#515E63',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
};
