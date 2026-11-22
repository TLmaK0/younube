import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './app/AppProvider';
import { useT } from './app/context';
import { Layout } from './components/Layout';
import { Channel } from './pages/Channel';
import { Results } from './pages/Results';
import { Watch } from './pages/Watch';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/player.css';
import './styles/watch.css';
import './styles/channel.css';

function NotFound() {
  const t = useT();
  return <p className="empty">{t('page.notFound')}</p>;
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<div data-testid="home" />} />
            <Route path="/results" element={<Results />} />
            <Route path="/watch" element={<Watch />} />
            <Route path="/channel/:id" element={<Channel />} />
            <Route path="/c/:handle" element={<Channel />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}
