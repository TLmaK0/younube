import { translate } from './lib/i18n';

export function App() {
  return <h1>{translate('es', 'app.name')}</h1>;
}
