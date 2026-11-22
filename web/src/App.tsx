import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './app/AppProvider';
import { LibraryProvider } from './app/LibraryProvider';
import { PlayerProvider } from './app/PlayerProvider';
import { Layout } from './components/Layout';
import { routes } from './routes';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/player.css';
import './styles/player-extra.css';
import './styles/watch.css';
import './styles/channel.css';
import './styles/library.css';
import './styles/shorts.css';
import './styles/chrome.css';
import './styles/cardmenu.css';

export function App() {
  return (
    <AppProvider>
      <LibraryProvider>
        <BrowserRouter>
          <PlayerProvider>
            <Layout>
              <Routes>
                {routes.map(([path, element]) => (
                  <Route key={path} path={path} element={element} />
                ))}
              </Routes>
            </Layout>
          </PlayerProvider>
        </BrowserRouter>
      </LibraryProvider>
    </AppProvider>
  );
}
