export const darkColors = {
  bg: {
    base: '#0A130F',
    gradientTop: '#1F3A2A',
    gradientBottom: '#0A130F',
  },
  surface: {
    glass: 'rgba(14,24,19,0.85)',
    glassStrong: 'rgba(255,255,255,0.05)',
    avatar: 'rgba(255,255,255,0.10)',
    border: 'rgba(255,255,255,0.06)',
  },
  accent: {
    lime: '#C6F57E',
    limeSoft: 'rgba(198,245,126,0.15)',
    yellow: '#F2F7A1',
    glow: 'rgba(198,245,126,0.08)',
    glowFaint: 'rgba(198,245,126,0.05)',
    glowWarm: 'rgba(242,247,161,0.06)',
  },
  heroGradient: ['#1F5634', '#2D7342', '#4F9152'] as [string, string, string],
  pageGradient: ['#2A6B3E', 'rgba(42,107,62,0)'] as [string, string],
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255,255,255,0.60)',
    tertiary: 'rgba(255,255,255,0.38)',
    onAccent: '#0B1410',
  },
  semantic: {
    positive: '#008837',
    negative: '#F25C54',
    negativeSoft: 'rgba(255,138,122,0.15)',
    warning: '#F5C542',
  },
  control: {
    primary: '#C4CCC7',
    onPrimary: '#0B1410',
    selected: 'rgba(255,255,255,0.08)',
    onSelected: '#FFFFFF',
  },
  segment: {
    track: 'rgba(255,255,255,0.06)',
    active: 'rgba(255,255,255,0.14)',
  },
  tabBar: {
    background: 'rgba(14,22,17,0.95)',
    material: 'rgba(14,22,17,0.55)',
    materialEdge: 'rgba(255,255,255,0.08)',
    activeCircle: 'rgba(255,255,255,0.12)',
    activeBorder: 'rgba(255,255,255,0.16)',
    activeIcon: '#FFFFFF',
    shadow: '#000000',
  },
  onHero: {
    pill: 'rgba(255,255,255,0.16)',
    action: 'rgba(255,255,255,0.14)',
    shape: 'rgba(255,255,255,0.07)',
    label: 'rgba(255,255,255,0.72)',
    amount: '#FFFFFF',
    title: '#FFFFFF',
  },
};

export type Palette = typeof darkColors;

export const lightColors: Palette = {
  bg: {
    base: '#F9FAF7',
    gradientTop: '#DCEBD9',
    gradientBottom: '#F9FAF7',
  },
  surface: {
    glass: 'rgba(255,255,255,0.78)',
    glassStrong: 'rgba(255,255,255,0.96)',
    avatar: 'rgba(16,28,22,0.045)',
    border: 'rgba(16,28,22,0.10)',
  },
  accent: {
    lime: '#9FD95C',
    limeSoft: 'rgba(90,150,60,0.14)',
    yellow: '#E8F09A',
    glow: 'rgba(90,150,60,0.10)',
    glowFaint: 'rgba(90,150,60,0.06)',
    glowWarm: 'rgba(214,226,130,0.12)',
  },
  heroGradient: ['#5FBF72', '#97DE78', '#CFEE91'] as [string, string, string],
  pageGradient: ['#B4E39A', 'rgba(180,227,154,0)'] as [string, string],
  text: {
    primary: '#121A16',
    secondary: 'rgba(18,26,22,0.62)',
    tertiary: 'rgba(18,26,22,0.42)',
    onAccent: '#0B1410',
  },
  semantic: {
    positive: '#008837',
    negative: '#A11203',
    negativeSoft: 'rgba(192,86,74,0.14)',
    warning: '#C98A00',
  },
  control: {
    primary: '#121A16',
    onPrimary: '#FFFFFF',
    selected: 'rgba(16,28,22,0.08)',
    onSelected: '#121A16',
  },
  segment: {
    track: 'rgba(16,28,22,0.05)',
    active: '#FFFFFF',
  },
  tabBar: {
    background: 'rgba(255,255,255,0.96)',
    material: 'rgba(255,255,255,0.55)',
    materialEdge: 'rgba(255,255,255,0.75)',
    activeCircle: 'rgba(16,28,22,0.07)',
    activeBorder: 'rgba(16,28,22,0.08)',
    activeIcon: '#121A16',
    shadow: 'rgba(18,26,22,0.35)',
  },
  onHero: {
    pill: 'rgba(255,255,255,0.45)',
    action: 'rgba(255,255,255,0.38)',
    shape: 'rgba(255,255,255,0.22)',
    label: 'rgba(11,20,16,0.7)',
    amount: '#1A2E22',
    title: '#1A2E22',
  },
};
