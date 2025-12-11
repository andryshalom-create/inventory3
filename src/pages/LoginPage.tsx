import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Cpu, Zap, LogIn, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim() || !password.trim()) {
      toast({
        title: 'Campos requeridos',
        description: 'Por favor ingresa email y contraseña',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    const { error } = await login(email, password);
    setIsLoading(false);

    if (error) {
      toast({
        title: 'Error de autenticación',
        description: error,
        variant: 'destructive'
      });
    } else {
      toast({
        title: 'Bienvenido',
        description: 'Has iniciado sesión correctamente'
      });
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="relative">
            <Cpu className="h-12 w-12 text-primary" />
            <Zap className="h-4 w-4 text-warning absolute -top-1 -right-1" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              Component<span className="text-primary">Lab</span>
            </h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">
              Inventory Management
            </p>
          </div>
        </div>

        {/* Login Card */}
        <div className="inventory-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-6 text-center">
            Iniciar Sesión
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full gap-2" 
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {isLoading ? 'Ingresando...' : 'Ingresar'}
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">o</span>
              </div>
            </div>

            <Link to="/register">
              <Button 
                type="button" 
                variant="outline"
                className="w-full gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Registrar nuevo usuario
              </Button>
            </Link>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Los nuevos usuarios requieren aprobación de un administrador
        </p>
      </div>
    </div>
  );
}
