import { BrowserRouter } from 'react-router-dom';
import { ToastViewport } from './components/ui/ToastViewport';
import { AuthProvider } from './contexts/AuthContext';
import { PublicConfigProvider } from './contexts/PublicConfigContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <ToastProvider>
      <PublicConfigProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <ToastViewport />
          </BrowserRouter>
        </AuthProvider>
      </PublicConfigProvider>
    </ToastProvider>
  );
}

export default App;
