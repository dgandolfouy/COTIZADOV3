
/** @copyright 2026 Daniel Gandolfo - Todos los derechos reservados */

import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { EyeIcon, EyeOffIcon } from './IconComponents';
import RRLogoFullIcon from './RRLogoFullIcon';
import { supabase } from '../src/supabase';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      if (data.user) {
        // Fetch profile
        let { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profileError && profileError.code === 'PGRST116') {
          // Si no hay perfil, lo creamos automáticamente (igual que en App.tsx)
          const email = data.user.email || '';
          let role = UserRole.AsistenteComercial;
          
          if (email === 'daniel@rretiquetas.com.uy') role = UserRole.Admin;
          else if (email === 'gonzalo@rretiquetas.com.uy') role = UserRole.Director;
          else if (email === 'pablo@rretiquetas.com.uy') role = UserRole.Gerencia;
          else if (email === 'maximiliano@rretiquetas.com.uy') role = UserRole.Gerencia;

          const newProfile = {
              id: data.user.id,
              nombre: email.split('@')[0],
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
          
          if (createError) throw createError;
          profile = createdData;
          profileError = null;
        } else if (profileError) {
          throw profileError;
        }

        if (profile) {
          onLogin({
            id: profile.id,
            nombre: profile.nombre,
            email: data.user.email || '',
            role: profile.role as UserRole,
            notificationPreferences: profile.notification_preferences
          });
        }
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Error al iniciar sesión.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100 dark:bg-gray-900 transition-colors animate-fade-in">
      <div className="flex-grow flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 sm:p-8 space-y-6 sm:space-y-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 transition-transform duration-500 ease-out transform translate-y-0 opacity-100">
            <div className="flex flex-col items-center text-center">
                <RRLogoFullIcon className="h-32 sm:h-40 w-auto mb-6" />
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Iniciar Sesión</h2>
                <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-green-500"></span>
                    <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400">
                      Sistema RR Etiquetas (Supabase)
                    </p>
                </div>
            </div>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              
              <div>
                <label htmlFor="email" className="block text-lg font-medium text-gray-700 dark:text-gray-300">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full p-3 sm:p-4 text-lg border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 focus:ring-orange-500 focus:border-orange-500 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="tu@email.com"
                />
              </div>

              <div>
                <label htmlFor="password"className="block text-lg font-medium text-gray-700 dark:text-gray-300">
                  Contraseña
                </label>
                <div className="relative mt-1">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full p-3 sm:p-4 text-lg border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 focus:ring-orange-500 focus:border-orange-500 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 pr-10"
                    placeholder="Contraseña..."
                  />
                   <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 focus:outline-none"
                    >
                      {showPassword ? <EyeOffIcon className="h-6 w-6" /> : <EyeIcon className="h-6 w-6" />}
                    </button>
                </div>
              </div>

               {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-md text-base font-medium">
                    {error}
                </div>
            )}

              <div className="mt-6">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-3 sm:py-4 px-4 border border-transparent text-lg font-bold rounded-md shadow-md text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all transform hover:scale-[1.02] disabled:opacity-50"
                >
                  {loading ? 'Ingresando...' : 'Ingresar'}
                </button>
              </div>
            </form>
          </div>
      </div>
    </div>
  );
};

export default Login;
