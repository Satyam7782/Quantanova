import { BrowserRouter } from 'react-router-dom';
import { ToastViewport } from './components/ui/ToastViewport';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { PublicConfigProvider } from './contexts/PublicConfigContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <ToastProvider>
      <PublicConfigProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
              <AppRoutes />
              <ToastViewport />
            </BrowserRouter>
          </NotificationProvider>
        </AuthProvider>
      </PublicConfigProvider>
    </ToastProvider>
  );
}

export default App;
