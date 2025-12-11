// Local authentication system using localStorage
import type { UserRole } from '@/types/inventory';

export interface LocalUser {
  id: string;
  email: string;
  password: string; // In a real app, this would be hashed
  displayName: string;
  role: UserRole;
  createdAt: string;
}

const USERS_KEY = 'componentlab-users';
const CURRENT_USER_KEY = 'componentlab-current-user';

// Initialize with a default admin user if no users exist
function initializeDefaultUser() {
  const users = getUsers();
  if (users.length === 0) {
    const defaultUser: LocalUser = {
      id: crypto.randomUUID(),
      email: 'admin@componentlab.local',
      password: 'admin123', // Default password
      displayName: 'Administrator',
      role: 'superuser',
      createdAt: new Date().toISOString()
    };
    saveUsers([defaultUser]);
  }
}

export function getUsers(): LocalUser[] {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: LocalUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): LocalUser | null {
  try {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: LocalUser | null) {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function loginUser(email: string, password: string): { user: LocalUser | null; error: string | null } {
  initializeDefaultUser();
  
  const users = getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    return { user: null, error: 'Usuario no encontrado' };
  }
  
  if (user.password !== password) {
    return { user: null, error: 'Contraseña incorrecta' };
  }
  
  setCurrentUser(user);
  return { user, error: null };
}

export function logoutUser() {
  setCurrentUser(null);
}

export function registerUser(email: string, password: string, displayName: string): { user: LocalUser | null; error: string | null } {
  const users = getUsers();
  
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { user: null, error: 'El email ya está registrado' };
  }
  
  const isFirstUser = users.length === 0;
  
  const newUser: LocalUser = {
    id: crypto.randomUUID(),
    email,
    password,
    displayName: displayName || email.split('@')[0],
    role: isFirstUser ? 'superuser' : 'viewer', // First user is admin
    createdAt: new Date().toISOString()
  };
  
  saveUsers([...users, newUser]);
  setCurrentUser(newUser);
  
  return { user: newUser, error: null };
}

export function updateUserRole(userId: string, role: UserRole): boolean {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) return false;
  
  users[userIndex].role = role;
  saveUsers(users);
  
  // Update current user if it's the same
  const currentUser = getCurrentUser();
  if (currentUser?.id === userId) {
    setCurrentUser(users[userIndex]);
  }
  
  return true;
}

export function deleteUser(userId: string): boolean {
  const users = getUsers();
  const filtered = users.filter(u => u.id !== userId);
  
  if (filtered.length === users.length) return false;
  
  saveUsers(filtered);
  return true;
}

// Initialize on load
initializeDefaultUser();
