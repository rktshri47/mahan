import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Service {
  id: string;
  name: string;
  title: string;
  is_active: boolean;
}

interface SubService {
  id: string;
  service_id: string;
  name: string;
  description: string;
  estimated_time: string;
  price_range: string;
  is_popular: boolean | null;
  is_emergency: boolean | null;
  is_active: boolean;
  created_at: string;
  services?: Service;
}

export const SubServiceManagement = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [subServices, setSubServices] = useState<SubService[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSubService, setEditingSubService] = useState<SubService | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    service_id: "",
    name: "",
    description: "",
    estimated_time: "",
    price_range: "",
    is_popular: false,
    is_emergency: false,
    is_active: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [servicesRes, subServicesRes] = await Promise.all([
        supabase.from("services").select("id, name, title, is_active").order("title"),
        supabase.from("sub_services").select("*, services(id, name, title, is_active)").order("created_at", { ascending: false })
      ]);

      if (servicesRes.error) throw servicesRes.error;
      if (subServicesRes.error) throw subServicesRes.error;

      setServices(servicesRes.data || []);
      setSubServices(subServicesRes.data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSubService) {
        const { error } = await supabase
          .from("sub_services")
          .update(formData)
          .eq("id", editingSubService.id);

        if (error) throw error;
        toast({ title: "Sub-service updated successfully" });
      } else {
        const { error } = await supabase
          .from("sub_services")
          .insert([formData]);

        if (error) throw error;
        toast({ title: "Sub-service created successfully" });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sub-service?")) return;

    try {
      const { error } = await supabase
        .from("sub_services")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast({ title: "Sub-service deleted successfully" });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (subService: SubService) => {
    setEditingSubService(subService);
    setFormData({
      service_id: subService.service_id,
      name: subService.name,
      description: subService.description,
      estimated_time: subService.estimated_time,
      price_range: subService.price_range,
      is_popular: subService.is_popular ?? false,
      is_emergency: subService.is_emergency ?? false,
      is_active: subService.is_active,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingSubService(null);
    setFormData({
      service_id: "",
      name: "",
      description: "",
      estimated_time: "",
      price_range: "",
      is_popular: false,
      is_emergency: false,
      is_active: true,
    });
  };

  const filteredSubServices = subServices.filter(
    (subService) =>
      subService.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      subService.services?.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-heading font-bold">Sub-Service Management</h2>
          <p className="text-muted-foreground">Manage specific service offerings within categories</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Sub-Service
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingSubService ? "Edit Sub-Service" : "Create New Sub-Service"}</DialogTitle>
              <DialogDescription>
                {editingSubService ? "Update the sub-service details" : "Add a new sub-service offering"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="service_id">Parent Service Category</Label>
                <Select
                  value={formData.service_id}
                  onValueChange={(value) => setFormData({ ...formData, service_id: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service category" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Sub-Service Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Deep Cleaning"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Detailed description of the sub-service"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="estimated_time">Estimated Time</Label>
                  <Input
                    id="estimated_time"
                    placeholder="e.g., 2-3 hours"
                    value={formData.estimated_time}
                    onChange={(e) => setFormData({ ...formData, estimated_time: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price_range">Price Range</Label>
                  <Input
                    id="price_range"
                    placeholder="e.g., ₹299 - ₹599"
                    value={formData.price_range}
                    onChange={(e) => setFormData({ ...formData, price_range: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-6">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_popular"
                    checked={formData.is_popular}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_popular: checked })}
                  />
                  <Label htmlFor="is_popular">Popular</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_emergency"
                    checked={formData.is_emergency}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_emergency: checked })}
                  />
                  <Label htmlFor="is_emergency">Emergency Service</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingSubService ? "Update" : "Create"} Sub-Service
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search sub-services..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="text-center py-8">Loading sub-services...</div>
      ) : (
        <ScrollArea className="h-[600px]">
          <div className="grid gap-4">
            {filteredSubServices.map((subService) => (
              <Card key={subService.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {subService.name}
                        {subService.is_popular && (
                          <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded-sm">
                            Popular
                          </span>
                        )}
                        {subService.is_emergency && (
                          <span className="text-xs bg-destructive text-destructive-foreground px-2 py-1 rounded-sm">
                            Emergency
                          </span>
                        )}
                        {!subService.services?.is_active && (
                          <span className="text-xs bg-yellow-500 text-white px-2 py-1 rounded-sm">
                            Parent Disabled
                          </span>
                        )}
                        {!subService.is_active && subService.services?.is_active && (
                          <span className="text-xs bg-destructive text-destructive-foreground px-2 py-1 rounded-sm">
                            Inactive
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription>
                        {subService.services?.title} • {subService.price_range} • {subService.estimated_time}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Label 
                          htmlFor={`active-${subService.id}`} 
                          className={`text-xs cursor-pointer ${!subService.services?.is_active ? 'text-muted-foreground' : ''}`}
                        >
                          {subService.is_active ? 'Active' : 'Inactive'}
                        </Label>
                        <Switch
                          id={`active-${subService.id}`}
                          checked={subService.is_active}
                          disabled={!subService.services?.is_active}
                          onCheckedChange={async (checked) => {
                            try {
                              const { error } = await supabase
                                .from("sub_services")
                                .update({ is_active: checked })
                                .eq("id", subService.id);
                              
                              if (error) throw error;
                              toast({ 
                                title: `Sub-service ${checked ? 'activated' : 'deactivated'}`,
                              });
                              fetchData();
                            } catch (error: any) {
                              toast({
                                title: "Error",
                                description: error.message,
                                variant: "destructive",
                              });
                            }
                          }}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleEdit(subService)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(subService.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{subService.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};
