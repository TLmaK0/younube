// webOS / browser entry: the same App as Android TV and Apple TV, through react-native-web (issue #73).
import { AppRegistry } from 'react-native';
import App from '../App';

AppRegistry.registerComponent('YouNube', () => App);
AppRegistry.runApplication('YouNube', { rootTag: document.getElementById('root') });
