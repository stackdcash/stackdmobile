import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useBudgetStore } from './store/useBudgetStore';
import { useStreakStore } from './store/useStreakStore';
import { useCheckInReminder } from './hooks/useCheckInReminder';
import { BottomNav } from './components/layout/BottomNav';
import { Sidebar } from './components/layout/Sidebar';
import { FullScreenLoader } from './components/shared/LoadingSpinner';
import { Landing } from './pages/Landing';
import { Auth } from './pages/Auth';
import { Onboarding } from './pages/Onboarding';
import { Home } from './pages/Home';
import { QuickAdd } from './pages/QuickAdd';
import { Calendar } from './pages/Calendar';
import { Activity } from './pages/Activity';
import { Trends } from './pages/Trends';
import { Goals } from './pages/Goals';
import { Settings } from './pages/Settings';
import { Upgrade } from './pages/Upgrade';

/** Requires a Supabase session; loads the user's data into the stores. */
function RequireAuth() {
  const session = useAuthStore((s) => s.session);
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    if (!userId) return;
    void useBudgetStore.getState().loadAll(userId);
    void useStreakStore.getState().loadCheckIns(userId);
  }, [userId]);

  // Schedules the daily check-in reminder notification.
  useCheckInReminder();

  if (!session) return <Navigate to="/auth" replace />;
  return <Outlet />;
}

/** The tabbed shell (Home/Trends/Add/Goals/Settings) with the fixed bottom nav. */
function TabLayout() {
  const user = useAuthStore((s) => s.user);
  if (user && !user.onboarding_complete) {
    return <Navigate to="/onboarding" replace />;
  }
  return (
    <div className="min-h-svh md:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <main className="pb-28 md:pb-12">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}

function AppRoutes() {
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    void useAuthStore.getState().init();
  }, []);

  if (!initialized) return <FullScreenLoader />;

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />

      <Route element={<RequireAuth />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/upgrade" element={<Upgrade />} />

        <Route element={<TabLayout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/add" element={<QuickAdd />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
