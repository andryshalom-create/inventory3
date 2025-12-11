import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { useInventoryStore } from '@/store/inventory-store';
import { useToast } from '@/hooks/use-toast';
import type { Component } from '@/types/inventory';

export function AddComponentDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    designator: '',
    mfgPn: '',
    labStock: 0,
    manufacturer: '',
  });

  const { 
    selectedWorkspaceId, 
    selectedProjectId, 
    selectedVersionId, 
    addComponent 
  } = useInventoryStore();
  const { toast } = useToast();

  const canAdd = selectedWorkspaceId && selectedProjectId && selectedVersionId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canAdd) {
      toast({
        title: "Cannot add component",
        description: "Please select a version first",
        variant: "destructive"
      });
      return;
    }

    if (!formData.description && !formData.mfgPn) {
      toast({
        title: "Validation error",
        description: "Please provide at least a description or MFG PN",
        variant: "destructive"
      });
      return;
    }

    const component: Component = {
      id: crypto.randomUUID(),
      description: formData.description,
      designator: formData.designator,
      mfgPn: formData.mfgPn,
      labStock: formData.labStock,
      manufacturer: formData.manufacturer,
    };

    addComponent(selectedWorkspaceId, selectedProjectId, selectedVersionId, component);
    
    toast({
      title: "Component added",
      description: `Added "${formData.description || formData.mfgPn}" to inventory`
    });

    setFormData({
      description: '',
      designator: '',
      mfgPn: '',
      labStock: 0,
      manufacturer: '',
    });
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2" disabled={!canAdd}>
          <Plus className="h-4 w-4" />
          Add Component
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Component</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="e.g., RES SMD 10K OHM 1% 0603"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="designator">Designator</Label>
              <Input
                id="designator"
                value={formData.designator}
                onChange={(e) => setFormData(prev => ({ ...prev, designator: e.target.value }))}
                placeholder="e.g., R1, R2, R3"
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mfgPn">MFG PN</Label>
              <Input
                id="mfgPn"
                value={formData.mfgPn}
                onChange={(e) => setFormData(prev => ({ ...prev, mfgPn: e.target.value }))}
                placeholder="e.g., RC0603FR-0710K"
                className="font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="manufacturer">Manufacturer</Label>
              <Input
                id="manufacturer"
                value={formData.manufacturer}
                onChange={(e) => setFormData(prev => ({ ...prev, manufacturer: e.target.value }))}
                placeholder="e.g., Yageo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="labStock">Lab Stock</Label>
              <Input
                id="labStock"
                type="number"
                min={0}
                value={formData.labStock}
                onChange={(e) => setFormData(prev => ({ ...prev, labStock: parseInt(e.target.value) || 0 }))}
                className="font-mono"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Add Component
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
