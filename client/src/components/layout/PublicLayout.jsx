import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import FloatingMessagesButton from './FloatingMessagesButton';

const PublicLayout = () => {
  const location = useLocation();
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <div key={location.pathname} className="animate-fade-up">
          <Outlet />
        </div>
      </main>
      <Footer />
      <FloatingMessagesButton />
    </div>
  );
};

export default PublicLayout;
