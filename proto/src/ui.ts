// Sizes are those of YouTube's TV app screenshots (android/art/reference, 1280x720), scaled to the screen.
import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const scale = width / 1280;

/** A length of the 1280x720 reference screenshots, on this screen. */
export const u = (px: number) => Math.round(px * scale);

export const C = {
  bg: '#0f0f0f',
  text: '#f1f1f1',
  sub: '#aaaaaa',
  pill: '#272727',
  red: '#ff0033',
  focus: '#ffffff',
};
