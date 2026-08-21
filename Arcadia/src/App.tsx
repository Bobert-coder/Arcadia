import { useRoute } from '@/hooks/useRoute';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Home from '@/pages/Home';
import Player from '@/pages/Player';
import Leaderboard from '@/pages/Leaderboard';

export default function App() {
  const route = useRoute();

  let page;
  if (route.path === '/game') {
    page = <Player id={route.params.get('id')} />;
  } else if (route.path === '/leaderboard') {
    page = <Leaderboard initialGame={route.params.get('game')} />;
  } else {
    page = <Home />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}
