import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { WelcomePage } from './pages/WelcomePage';
import { WorkspacePage } from './pages/WorkspacePage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillsPage } from './pages/SkillsPage';

const router = createBrowserRouter([
  { path: '/', element: <WelcomePage /> },
  {
    element: <AppShell />,
    children: [
      { path: '/editor', element: <WorkspacePage /> },
      { path: '/skills', element: <SkillsPage /> },
    ],
  },
  { path: '/settings', element: <SettingsPage /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
