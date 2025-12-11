import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  loginUser, 
  logoutUser, 
  registerUser, 
  getCurrentUser,
  type LocalUser 
} from '@/lib/local-auth';
import type { UserRole } from '@/types/inventory';

// Commenting out Supabase imports - now using local auth
// import { User, Session } from '@supabase/supabase-js';
// import { supabase } from '@/integrations/supabase/client';
// import type { Database } from '@/integrations/supabase/types';

interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<{ error: string | null }>;
  hasRole: (role: UserRole) => boolean;
  canEdit: () => boolean;
  isAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function localUserToAuthUser(localUser: LocalUser): AuthUser {
  return {
    id: localUser.id,
    email: localUser.email,
    displayName: localUser.displayName,
    role: localUser.role
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing user in localStorage
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(localUserToAuthUser(currentUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ error: string | null }> => {
    const { user: localUser, error } = loginUser(email, password);
    
    if (error) {
      return { error };
    }
    
    if (localUser) {
      setUser(localUserToAuthUser(localUser));
    }
    
    return { error: null };
  };

  const logout = async () => {
    logoutUser();
    setUser(null);
  };

  const register = async (email: string, password: string, displayName: string): Promise<{ error: string | null }> => {
    const { user: localUser, error } = registerUser(email, password, displayName);
    
    if (error) {
      return { error };
    }
    
    if (localUser) {
      setUser(localUserToAuthUser(localUser));
    }
    
    return { error: null };
  };

  const hasRole = (role: UserRole): boolean => {
    if (!user) return false;
    if (user.role === 'superuser') return true;
    return user.role === role;
  };

  const canEdit = (): boolean => {
    return hasRole('editor') || hasRole('superuser');
  };

  const isAdmin = (): boolean => {
    return user?.role === 'superuser';
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      logout, 
      register,
      hasRole, 
      canEdit, 
      isAdmin 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
