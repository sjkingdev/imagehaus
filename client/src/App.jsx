import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useMe } from './hooks/useMe';
import Header from './components/Header';
import AuthPage from './pages/AuthPage';
import FoldersPage from './pages/FoldersPage';
import FolderPage from './pages/FolderPage';
import ImagePage from './pages/ImagePage';
import NotFoundPage from './pages/NotFoundPage';

function Splash() {
  return <div className="splash" role="status" aria-label="Loading" />;
}

function RequireAuth() {
  const { data: user, isPending } = useMe();
  const location = useLocation();
  if (isPending) return <Splash />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return (
    <>
      <Header user={user} />
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}

function GuestOnly() {
  const { data: user, isPending } = useMe();
  if (isPending) return <Splash />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route path="/" element={<FoldersPage />} />
        <Route path="/folders/:folderId" element={<FolderPage />} />
        <Route path="/images/:imageId" element={<ImagePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
