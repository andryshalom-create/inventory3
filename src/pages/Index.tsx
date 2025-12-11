import { Header } from '@/components/Header';
import { WorkspaceSidebar } from '@/components/WorkspaceSidebar';
import { ComponentsTable } from '@/components/ComponentsTable';
import { useInventoryStore } from '@/store/inventory-store';
import { Upload, ArrowRight, Package, Search, History, Download } from 'lucide-react';

const Index = () => {
  const { workspaces } = useInventoryStore();
  const hasData = workspaces.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 flex-shrink-0 hidden md:block">
          <WorkspaceSidebar />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {hasData ? (
            <ComponentsTable />
          ) : (
            <WelcomeScreen />
          )}
        </main>
      </div>
    </div>
  );
};

function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-2xl text-center animate-fade-in">
        {/* Hero */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 mb-6">
            <Package className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">
            Welcome to <span className="text-gradient">ComponentLab</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Manage your electronic components inventory with ease. Import from Excel, track stock levels, and stay organized.
          </p>
        </div>

        {/* Getting Started */}
        <div className="bg-card/50 rounded-xl border border-border p-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center justify-center gap-2">
            <ArrowRight className="h-5 w-5 text-primary" />
            Get Started
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <StepCard
              icon={<Upload className="h-5 w-5" />}
              title="Import Excel"
              description="Upload your .xlsx file with component data. Each sheet becomes a workspace."
            />
            <StepCard
              icon={<Search className="h-5 w-5" />}
              title="Search & Filter"
              description="Find components instantly with global search and designator filters."
            />
            <StepCard
              icon={<Package className="h-5 w-5" />}
              title="Manage Stock"
              description="Track quantities, deduct usage, and never run out of parts."
            />
            <StepCard
              icon={<History className="h-5 w-5" />}
              title="Audit History"
              description="All changes are tracked. Restore deleted items anytime."
            />
          </div>
        </div>

        {/* Expected Format */}
        <div className="bg-muted/30 rounded-lg p-4 text-left">
          <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
            <Download className="h-4 w-4 text-primary" />
            Expected Excel Format
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-background/50 rounded px-2 py-1.5">
              <span className="text-muted-foreground">Col B:</span>
              <span className="ml-1 text-foreground">Description</span>
            </div>
            <div className="bg-background/50 rounded px-2 py-1.5">
              <span className="text-muted-foreground">Col C:</span>
              <span className="ml-1 text-foreground">Designator</span>
            </div>
            <div className="bg-background/50 rounded px-2 py-1.5">
              <span className="text-muted-foreground">Col E:</span>
              <span className="ml-1 text-foreground">MFG PN</span>
            </div>
            <div className="bg-background/50 rounded px-2 py-1.5">
              <span className="text-muted-foreground">Col H:</span>
              <span className="ml-1 text-foreground">Lab Stock</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Column K should contain: <code className="bg-background/50 px-1 rounded">Project / Version</code>
          </p>
        </div>
      </div>
    </div>
  );
}

function StepCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex gap-3 p-3 rounded-lg bg-muted/30 border border-border/50">
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
    </div>
  );
}

export default Index;
