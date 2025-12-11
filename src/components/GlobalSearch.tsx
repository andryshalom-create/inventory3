import { useState, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useInventoryStore } from '@/store/inventory-store';
import { cn } from '@/lib/utils';
import type { SearchResult } from '@/types/inventory';

export function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const { searchQuery, setSearchQuery, searchComponents, setSelectedWorkspace, setSelectedProject, setSelectedVersion } = useInventoryStore();

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      const searchResults = searchComponents(query);
      setResults(searchResults.slice(0, 20));
      setIsOpen(true);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  }, [searchComponents, setSearchQuery]);

  const handleSelectResult = (result: SearchResult) => {
    setSelectedWorkspace(result.workspace.id);
    setSelectedProject(result.project.id);
    setSelectedVersion(result.version.id);
    setIsOpen(false);
    setSearchQuery('');
    setResults([]);
  };

  const getStockClass = (stock: number) => {
    if (stock === 0) return 'stock-low';
    if (stock < 10) return 'stock-medium';
    return 'stock-good';
  };

  return (
    <div className="relative w-full max-w-xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search components, projects, versions..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10 pr-10 bg-secondary/50 border-border/50 focus:border-primary/50 focus:ring-primary/20"
        />
        {searchQuery && (
          <button
            onClick={() => { setSearchQuery(''); setResults([]); setIsOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto animate-fade-in">
          {results.map((result, idx) => (
            <button
              key={`${result.component.id}-${idx}`}
              onClick={() => handleSelectResult(result)}
              className="w-full text-left px-4 py-3 hover:bg-muted/50 border-b border-border/30 last:border-b-0 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {result.component.description || result.component.mfgPn}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {result.component.designator}
                  </p>
                  <p className="text-xs text-primary/80 mt-1">
                    {result.workspace.name} → {result.project.name} → {result.version.name}
                  </p>
                </div>
                <span className={cn('stock-badge', getStockClass(result.component.labStock))}>
                  {result.component.labStock}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {isOpen && searchQuery.length >= 2 && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-50 p-6 text-center animate-fade-in">
          <p className="text-muted-foreground text-sm">No components found for "{searchQuery}"</p>
        </div>
      )}
    </div>
  );
}
