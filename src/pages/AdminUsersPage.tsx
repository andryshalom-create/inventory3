import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  UserPlus, 
  Shield, 
  Eye, 
  Pencil, 
  Loader2,
  KeyRound,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { 
  getUsers, 
  saveUsers, 
  registerUser,
  updateUserRole,
  deleteUser,
  type LocalUser 
} from '@/lib/local-auth';
import type { UserRole } from '@/types/inventory';

// Commenting out Supabase - now using local auth
// import { supabase } from '@/integrations/supabase/client';
// import type { Database } from '@/integrations/supabase/types';

interface UserWithRole {
  id: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  createdAt: string;
}

export default function AdminUsersPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [resetPasswordDialog, setResetPasswordDialog] = useState<UserWithRole | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<UserWithRole | null>(null);
  
  // Create user form
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('viewer');
  const [creating, setCreating] = useState(false);

  // Reset password form
  const [resetPassword, setResetPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const fetchUsers = () => {
    const localUsers = getUsers();
    const usersWithRoles: UserWithRole[] = localUsers.map(user => ({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      createdAt: user.createdAt
    }));
    setUsers(usersWithRoles);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async () => {
    if (!newEmail.trim() || !newPassword.trim()) {
      toast({
        title: 'Campos requeridos',
        description: 'Email y contraseña son obligatorios',
        variant: 'destructive'
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: 'Contraseña muy corta',
        description: 'La contraseña debe tener al menos 6 caracteres',
        variant: 'destructive'
      });
      return;
    }

    setCreating(true);
    
    // Create user locally
    const { error } = registerUser(newEmail, newPassword, newDisplayName || newEmail);
    
    if (error) {
      toast({
        title: 'Error al crear usuario',
        description: error,
        variant: 'destructive'
      });
      setCreating(false);
      return;
    }

    // Update role if not default
    if (newRole !== 'viewer') {
      const localUsers = getUsers();
      const newUser = localUsers.find(u => u.email.toLowerCase() === newEmail.toLowerCase());
      if (newUser) {
        updateUserRole(newUser.id, newRole);
      }
    }

    toast({
      title: 'Usuario creado',
      description: `Usuario ${newEmail} creado correctamente`
    });

    setNewEmail('');
    setNewPassword('');
    setNewDisplayName('');
    setNewRole('viewer');
    setCreateDialogOpen(false);
    setCreating(false);
    fetchUsers();
  };

  const handleResetPassword = async () => {
    if (!resetPasswordDialog || !resetPassword.trim()) {
      toast({
        title: 'Contraseña requerida',
        description: 'Ingresa la nueva contraseña',
        variant: 'destructive'
      });
      return;
    }

    if (resetPassword.length < 6) {
      toast({
        title: 'Contraseña muy corta',
        description: 'La contraseña debe tener al menos 6 caracteres',
        variant: 'destructive'
      });
      return;
    }

    setResetting(true);
    
    // Update password locally
    const localUsers = getUsers();
    const userIndex = localUsers.findIndex(u => u.id === resetPasswordDialog.id);
    
    if (userIndex !== -1) {
      localUsers[userIndex].password = resetPassword;
      saveUsers(localUsers);
      
      toast({
        title: 'Contraseña actualizada',
        description: `La contraseña de ${resetPasswordDialog.email} fue actualizada`
      });
    }

    setResetPassword('');
    setResetPasswordDialog(null);
    setResetting(false);
  };

  const handleUpdateRole = (userToUpdate: UserWithRole, newRole: UserRole) => {
    const success = updateUserRole(userToUpdate.id, newRole);
    
    if (success) {
      toast({
        title: 'Rol actualizado',
        description: `El rol de ${userToUpdate.email} ahora es ${newRole}`
      });
      fetchUsers();
    } else {
      toast({
        title: 'Error al actualizar rol',
        description: 'No se pudo actualizar el rol',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteUser = () => {
    if (!deleteDialog) return;
    
    const success = deleteUser(deleteDialog.id);
    
    if (success) {
      toast({
        title: 'Usuario eliminado',
        description: `${deleteDialog.email} ha sido eliminado`
      });
      fetchUsers();
    } else {
      toast({
        title: 'Error al eliminar',
        description: 'No se pudo eliminar el usuario',
        variant: 'destructive'
      });
    }
    
    setDeleteDialog(null);
  };

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'superuser': return <Shield className="h-4 w-4 text-primary" />;
      case 'editor': return <Pencil className="h-4 w-4 text-warning" />;
      case 'viewer': return <Eye className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20">
        <div className="h-full px-6 flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-foreground">
              Administrar Usuarios
            </h1>
            <p className="text-xs text-muted-foreground">
              Gestión de accesos y roles (Local)
            </p>
          </div>
          <div className="ml-auto">
            <Button 
              size="sm" 
              className="gap-2"
              onClick={() => setCreateDialogOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              Crear Usuario
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="inventory-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Creado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <span className="font-medium">
                        {user.displayName || user.email.split('@')[0]}
                      </span>
                    </td>
                    <td>
                      <code className="text-sm text-muted-foreground">
                        {user.email}
                      </code>
                    </td>
                    <td>
                      <Select
                        value={user.role}
                        onValueChange={(value) => handleUpdateRole(user, value as UserRole)}
                        disabled={user.id === currentUser?.id}
                      >
                        <SelectTrigger className="w-32 h-8">
                          <div className="flex items-center gap-2">
                            {getRoleIcon(user.role)}
                            <SelectValue />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="viewer">
                            <div className="flex items-center gap-2">
                              <Eye className="h-4 w-4" />
                              Viewer
                            </div>
                          </SelectItem>
                          <SelectItem value="editor">
                            <div className="flex items-center gap-2">
                              <Pencil className="h-4 w-4" />
                              Editor
                            </div>
                          </SelectItem>
                          <SelectItem value="superuser">
                            <div className="flex items-center gap-2">
                              <Shield className="h-4 w-4" />
                              Superuser
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td>
                      <span className="text-sm text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setResetPasswordDialog(user)}
                          disabled={user.id === currentUser?.id}
                        >
                          <KeyRound className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteDialog(user)}
                          disabled={user.id === currentUser?.id}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Usuario</DialogTitle>
            <DialogDescription>
              El usuario recibirá acceso según el rol asignado.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-email">Email *</Label>
              <Input
                id="create-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="usuario@empresa.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-password">Contraseña *</Label>
              <Input
                id="create-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-name">Nombre (opcional)</Label>
              <Input
                id="create-name"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="Nombre del usuario"
              />
            </div>
            <div className="space-y-2">
              <Label>Rol</Label>
              <Select value={newRole} onValueChange={(v) => setNewRole(v as UserRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer - Solo lectura</SelectItem>
                  <SelectItem value="editor">Editor - Puede editar</SelectItem>
                  <SelectItem value="superuser">Superuser - Acceso total</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateUser} disabled={creating}>
              {creating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Crear Usuario
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPasswordDialog} onOpenChange={() => setResetPasswordDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Resetear Contraseña</DialogTitle>
            <DialogDescription>
              Nueva contraseña para {resetPasswordDialog?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <Label htmlFor="reset-password">Nueva Contraseña</Label>
              <Input
                id="reset-password"
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetPasswordDialog(null)}>
              Cancelar
            </Button>
            <Button onClick={handleResetPassword} disabled={resetting}>
              {resetting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Actualizar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de eliminar a {deleteDialog?.email}? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
