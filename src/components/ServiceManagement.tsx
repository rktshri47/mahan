import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { serviceCatalogueQuery } from "@/lib/service-categories";
import { ServiceCategoryManagement, type AdminCategory } from "./ServiceCategoryManagement";
import { ServiceCityManagement } from "./ServiceCityManagement";

const NO_CATEGORY = "none";

interface Service {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  price_range: string;
  is_popular: boolean | null;
  is_active: boolean;
  category_id: string | null;
  display_order: number;
  tagline: string | null;
  created_at: string;
}

const EMPTY_FORM = {
  name: "",
  title: "",
  description: "",
  tagline: "",
  icon: "",
  price_range: "",
  category_id: NO_CATEGORY,
  display_order: 0,
  is_popular: false,
  is_active: true,
};

export const ServiceManagement = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const { toast } = useToast();

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Customer screens cache the catalogue; refresh it after any admin change.
  const refreshCatalogue = () => queryClient.invalidateQueries({ queryKey: serviceCatalogueQuery.queryKey });

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from("service_categories")
      .select("id,title,description,note,theme,icon,display_order,is_active,is_featured")
      .order("display_order")
      .order("title");
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    setCategories(data);
    void refreshCatalogue();
  };

  useEffect(() => {
    fetchServices();
    fetchCategories();
  }, []);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("display_order")
        .order("title");

      if (error) throw error;
      setServices(data || []);
      void refreshCatalogue();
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
    const payload = {
      ...formData,
      tagline: formData.tagline.trim() || null,
      category_id: formData.category_id === NO_CATEGORY ? null : formData.category_id,
    };
    try {
      if (editingService) {
        const { error } = await supabase
          .from("services")
          .update(payload)
          .eq("id", editingService.id);

        if (error) throw error;
        toast({ title: "Service updated successfully" });
      } else {
        const { error } = await supabase
          .from("services")
          .insert([payload]);

        if (error) throw error;
        toast({ title: "Service created successfully" });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchServices();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return;

    try {
      const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast({ title: "Service deleted successfully" });
      fetchServices();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      title: service.title,
      description: service.description,
      tagline: service.tagline ?? "",
      icon: service.icon,
      price_range: service.price_range,
      category_id: service.category_id ?? NO_CATEGORY,
      display_order: service.display_order,
      is_popular: service.is_popular ?? false,
      is_active: service.is_active,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingService(null);
    setFormData(EMPTY_FORM);
  };

  const filteredServices = services.filter(
    (service) =>
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const serviceGroups = [
    ...categories.map((category) => ({
      key: category.id,
      title: category.title,
      hidden: !category.is_active,
      services: filteredServices.filter((service) => service.category_id === category.id),
    })),
    {
      key: NO_CATEGORY,
      title: "No category",
      hidden: false,
      services: filteredServices.filter(
        (service) => !categories.some((category) => category.id === service.category_id),
      ),
    },
  ].filter((group) => group.services.length > 0);

  return (
    <div className="space-y-6">
      <ServiceCityManagement />
      <ServiceCategoryManagement
        categories={categories}
        serviceCounts={Object.fromEntries(
          categories.map((category) => [
            category.id,
            services.filter((service) => service.category_id === category.id && service.is_active).length,
          ]),
        )}
        onChanged={fetchCategories}
      />

      <div className="flex justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-heading font-bold">Service Management</h2>
          <p className="text-muted-foreground">Manage your main service categories</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Service
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingService ? "Edit Service" : "Create New Service"}</DialogTitle>
              <DialogDescription>
                {editingService ? "Update the service details" : "Add a new service category"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name (lowercase, hyphens)</Label>
                  <Input
                    id="name"
                    placeholder="e.g., house-cleaning"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">Display Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., House Cleaning"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Service description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tagline">Short line (shown on the homepage)</Label>
                <Input
                  id="tagline"
                  placeholder="e.g., Pandit and samagri for every pooja"
                  maxLength={60}
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                  >
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_CATEGORY}>No category</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="display_order">Order within category</Label>
                  <Input
                    id="display_order"
                    type="number"
                    min={0}
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="icon">Icon Name (Lucide)</Label>
                  <Input
                    id="icon"
                    placeholder="e.g., Sparkles"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Browse icons at lucide.dev
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price_range">Price Range</Label>
                  <Input
                    id="price_range"
                    placeholder="e.g., Starting from ₹299"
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
                  <Label htmlFor="is_popular">Mark as Popular</Label>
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
                  {editingService ? "Update" : "Create"} Service
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search services..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="text-center py-8">Loading services...</div>
      ) : (
        <ScrollArea className="h-[600px]">
          <div className="grid gap-4">
            {serviceGroups.map((group) => (
              <div key={group.key} className="grid gap-4">
                <h3 className="font-heading text-lg font-semibold">
                  {group.title}
                  {group.hidden && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">(category switched off)</span>
                  )}
                </h3>
            {group.services.map((service) => (
              <Card key={service.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {service.title}
                        {service.is_popular && (
                          <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded-sm">
                            Popular
                          </span>
                        )}
                        {!service.is_active && (
                          <span className="text-xs bg-destructive text-destructive-foreground px-2 py-1 rounded-sm">
                            Inactive
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription>
                        <span className="font-mono text-xs">{service.name}</span> • {service.price_range}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`active-${service.id}`} className="text-xs text-muted-foreground cursor-pointer">
                          {service.is_active ? 'Active' : 'Inactive'}
                        </Label>
                        <Switch
                          id={`active-${service.id}`}
                          checked={service.is_active}
                          onCheckedChange={async (checked) => {
                            try {
                              const { error } = await supabase
                                .from("services")
                                .update({ is_active: checked })
                                .eq("id", service.id);
                              
                              if (error) throw error;
                              toast({ 
                                title: `Service ${checked ? 'activated' : 'deactivated'}`,
                                description: checked ? undefined : "All sub-services are now hidden from public view"
                              });
                              fetchServices();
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
                        <Button size="sm" variant="outline" onClick={() => handleEdit(service)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(service.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{service.description}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Order: {service.display_order} • Icon: {service.icon}
                  </p>
                </CardContent>
              </Card>
            ))}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};
