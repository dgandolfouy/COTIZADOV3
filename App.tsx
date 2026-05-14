
/** @copyright 2026 Daniel Gandolfo - Todos los derechos reservados */

import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { supabase } from './src/supabase';
import { User, UserRole } from './types';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import QuoteList from './components/QuoteList';
import QuoteDetail from './components/QuoteDetail';
import QuoteForm from './components/QuoteForm';
import AdminPanel from './components/AdminPanel';
import StatsDashboard from './components/StatsDashboard';
import StockDashboard from './components/StockDashboard';
import PurchaseOrdersMP from './components/PurchaseOrdersMP';

interface ProtectedRouteProps {
  user: User | null;
  children: React.ReactNode;
  requireAdmin?: boolean;
  allowedRoles?: UserRole[]; // Nueva prop para filtrar por array de roles
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ user, children, requireAdmin, allowedRoles }) => {
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Check Admin flag
  if (requireAdmin && user.role !== UserRole.Admin) {
      return <Navigate to="/" replace />;
  }

  // Check specific allowed roles list
  if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchProfile = useCallback(async (userId: string, email?: string) => {
    let { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    // Si no hay perfil por ID, buscamos por email para evitar duplicados manuales
    if (error && error.code === 'PGRST116' && email) {
        console.log('Perfil no encontrado por ID, buscando por email:', email);
        const { data: existingByEmail, error: emailError } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('email', email)
            .single();
        
        if (existingByEmail && !emailError) {
            console.log('Perfil encontrado por email, vinculando ID de Auth:', userId);
            // Intentamos actualizar el ID para vincularlo permanentemente
            const { error: updateIdError } = await supabase
                .from('user_profiles')
                .update({ id: userId })
                .eq('id', existingByEmail.id);
            
            if (!updateIdError) {
                data = { ...existingByEmail, id: userId };
                error = null;
            } else {
                console.warn('No se pudo actualizar el ID del perfil (posible FK), usando perfil existente con ID original.');
                data = existingByEmail;
                error = null;
            }
        } else {
            // Si realmente no existe, lo creamos
            console.log('Creando perfil automático para:', email);
            let role = UserRole.AsistenteComercial;
            
            // Asignación automática de roles por email
            let nombre = email.split('@')[0];
            if (email === 'daniel@rretiquetas.com.uy') { role = UserRole.Admin; nombre = 'Daniel Gandolfo'; }
            else if (email === 'gonzalo@rretiquetas.com.uy') { role = UserRole.Director; nombre = 'Gonzalo Candia'; }
            else if (email === 'pablo@rretiquetas.com.uy') { role = UserRole.Gerencia; nombre = 'Pablo Candia'; }
            else if (email === 'maximiliano@rretiquetas.com.uy') { role = UserRole.Gerencia; nombre = 'Maximiliano Candia'; }

            const newProfile = {
                id: userId,
                nombre: nombre,
                email: email,
                role: role,
                notification_preferences: {
                    emailNewQuote: true,
                    emailApproved: true,
                    emailRejected: true,
                    emailQuoted: true
                }
            };

            const { data: createdData, error: createError } = await supabase
                .from('user_profiles')
                .insert([newProfile])
                .select()
                .single();
            
            if (!createError) {
                data = createdData;
                error = null;
            } else {
                console.error('Error creando perfil:', createError);
            }
        }
    }

    if (data && !error) {
      setLoggedInUser({
        id: data.id,
        nombre: data.nombre,
        email: data.email || '', 
        role: data.role as UserRole,
        password: data.password || '',
        notificationPreferences: data.notification_preferences
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    console.log("App initialization started");
    
    // Safety timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      console.warn("App: Loading timeout reached (5s). Forcing loading to false.");
      setLoading(false);
    }, 5000);

    const initAuth = async () => {
      try {
        console.log("App: Checking active session...");
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error("App: Error getting session:", error);
          setLoading(false);
          return;
        }

        if (session) {
          console.log("App: Session found for:", session.user.email);
          await fetchProfile(session.user.id, session.user.email);
        } else {
          console.log("App: No active session found");
          setLoading(false);
        }
      } catch (err) {
        console.error("App: Auth initialization error:", err);
        setLoading(false);
      } finally {
        clearTimeout(timeoutId);
      }
    };

    initAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log("Auth state changed:", _event);
      if (session) {
        fetchProfile(session.user.id, session.user.email);
      } else {
        setLoggedInUser(null);
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const handleLogin = (user: User) => {
    setLoggedInUser(user);
    navigate('/');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLoggedInUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <Routes>
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route
          path="/"
          element={
            <ProtectedRoute user={loggedInUser}>
              <Dashboard user={loggedInUser!} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          <Route index element={<QuoteList />} />
          <Route path="new" element={<QuoteForm />} />
          <Route path="edit/:quoteId" element={<QuoteForm />} /> 
          <Route path="quote/:quoteId" element={<QuoteDetail />} />
          <Route 
            path="stats" 
            element={
                <ProtectedRoute user={loggedInUser} allowedRoles={[UserRole.Admin, UserRole.Cotizador, UserRole.Director, UserRole.Gerencia]}>
                    <StatsDashboard />
                </ProtectedRoute>
            } 
          />
          
          {/* RUTA PROTEGIDA: SOLO COTIZADOR, GERENCIA, ADMIN O DIRECTOR */}
          <Route 
            path="stock" 
            element={
                <ProtectedRoute user={loggedInUser} allowedRoles={[UserRole.Admin, UserRole.Cotizador, UserRole.Director, UserRole.Gerencia]}>
                    <StockDashboard />
                </ProtectedRoute>
            } 
          />

          <Route 
            path="purchase-orders" 
            element={
                <ProtectedRoute user={loggedInUser} allowedRoles={[UserRole.Admin, UserRole.Cotizador, UserRole.Director, UserRole.Gerencia]}>
                    <PurchaseOrdersMP />
                </ProtectedRoute>
            } 
          />
          
          <Route 
            path="admin" 
            element={
                <ProtectedRoute user={loggedInUser} requireAdmin={true}>
                    <AdminPanel />
                </ProtectedRoute>
            } 
          />
        </Route>
        <Route path="*" element={<Navigate to={loggedInUser ? "/" : "/login"} replace />} />
      </Routes>
    </div>
  );
};

export default App;
