// A video to open on start, for testing where remote keys can't be sent: on the Apple TV simulator,
// `simctl launch … -play <videoId>` (launch arguments become Settings). See launch.web.ts.
import { Platform, Settings } from 'react-native';

export function videoToPlay(): string | null {
  const v = Platform.OS === 'ios' ? Settings.get('play') : null;
  return typeof v === 'string' && v ? v : null;
}
