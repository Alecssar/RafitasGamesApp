// Valores visuales tomados de las exportaciones del Figma (frames de 390 px de ancho).
// Si se ajusta el diseño en Figma, actualizar aquí y se refleja en toda la app.

export const colors = {
  background: '#0E0F12',
  surface: '#17181C',
  surfaceAlt: '#212329',
  surfaceRow: '#25272E',
  border: '#2C2E37',
  borderStrong: '#3B3D43',

  text: '#F5F7FA',
  textMuted: '#98A2B3',
  textSubtle: '#78808D',
  textSoft: '#B7B7B8',

  red: '#FF494D',
  redBg: '#39171B',
  redSoft: '#3D1418',

  green: '#36CC6E',
  greenBg: '#153824',
  greenBorder: '#36CC6E',

  yellow: '#F6B341',
  yellowBg: '#41321C',

  orange: '#FF823C',
  orangeBg: '#4B3319',

  gray: '#98A2B3',
  grayBg: '#2A2C33',

  loginInputBg: '#1A1013',
  loginInputBorder: '#6C6668',
  loginIcon: '#B6B8B8',
  navInactive: '#C4C8D0',
  white: '#FFFFFF',
} as const;

// Color del item seleccionado en la barra inferior: igual que en Figma,
// cada pestaña tiene su propio tono.
export const tabTint = {
  inicio: { bg: '#3D1418', fg: '#FF494D' },
  consolas: { bg: '#274D10', fg: '#17D359' },
  caja: { bg: '#6D6435', fg: '#F6D241' },
  mas: { bg: '#19264E', fg: '#3D6BFF' },
} as const;

// Familias cargadas con expo-font (@expo-google-fonts). En Android no se debe
// combinar fontFamily personalizado con fontWeight, por eso cada peso es una familia.
export const fonts = {
  montserrat: 'Montserrat_400Regular',
  montserratMedium: 'Montserrat_500Medium',
  montserratSemiBold: 'Montserrat_600SemiBold',
  montserratBold: 'Montserrat_700Bold',
  lato: 'Lato_400Regular',
  latoBold: 'Lato_700Bold',
} as const;

export const radius = {
  card: 14,
  button: 12,
  input: 10,
  badge: 7,
} as const;

export const spacing = {
  screen: 18,
  gap: 10,
} as const;
