import { BrowserRouter } from 'react-router-dom';
import { ToastViewport } from './components/ui/ToastViewport';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <ToastViewport />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
