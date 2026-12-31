import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CATEGORY_THEMES, type CategoryRow } from "@/lib/service-categories";

export type AdminCategory = CategoryRow;

const THEME_LABELS: Record<(typeof CATEGORY_THEMES)[number], string> = {
  saffron: "Saffron",
  green: "Green",
  blue: "Blue",
  neutral: "Plain",
};

const EMPTY_FORM = { title: "", description: "", note: "", theme: "neutral", icon: "Sparkles" };

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

interface Props {
  categories: AdminCategory[];
  /** Active services per category id. */
  serviceCounts: Record<string, number>;
  onChanged: () => void;
}

export const ServiceCategoryManagement = ({ categories, serviceCounts, onChanged }: Props) => {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fail = (message: string) => toast({ title: "Error", description: message, variant: "destructive" });

  const openDialog = (category: AdminCategory | null) => {
    setEditing(category);
    setForm(
      category
        ? {
            title: category.title,
            description: category.description,
            note: category.note ?? "",
            theme: category.theme,
            icon: category.icon,
          }
        : EMPTY_FORM,
    );
    setDialogOpen(true);
  };

  const update = async (id: string, changes: Partial<Pick<AdminCategory, "is_active" | "is_featured">>) => {
    const { error } = await supabase.from("service_categories").update(changes).eq("id", id);
    if (error) {
      fail(error.message);
      return;
    }
    onChanged();
  };

  const move = async (index: number, direction: -1 | 1) => {
    const reordered = [...categories];
    const current = reordered[index];
    const neighbour = reordered[index + direction];
    if (!current || !neighbour) return;
    reordered[index] = neighbour;
    reordered[index + direction] = current;
    const results = await Promise.all(
      reordered.map((category, position) =>
        supabase.from("service_categories").update({ display_order: position + 1 }).eq("id", category.id),
      ),
    );
    const failed = results.find((result) => result.error);
    if (failed?.error) fail(failed.error.message);
    onChanged();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const values = {
      title: form.title.trim(),
      description: form.description.trim(),
      note: form.note.trim() || null,
      theme: form.theme,
      icon: form.icon.trim() || "Sparkles",
    };
    const { error } = editing
      ? await supabase.from("service_categories").update(values).eq("id", editing.id)
      : await supabase
          .from("service_categories")
          .insert([{ ...values, slug: slugify(values.title), display_order: categories.length + 1 }]);
    setSaving(false);
    if (error) {
      fail(error.message);
      return;
    }
    toast({ title: editing ? "Category updated" : "Category added" });
    setDialogOpen(false);
    onChanged();
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="font-heading text-xl">Categories</CardTitle>
          <CardDescription>
            Customers see a category only when it is active and has at least one active service.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={() => openDialog(null)}>
          <Plus className="w-4 h-4 mr-2" />
          Add
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {categories.map((category, index) => {
          const count = serviceCounts[category.id] ?? 0;
          return (
            <div
              key={category.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border px-3 py-2"
            >
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate font-medium">{category.title}</p>
                <p className="text-xs text-muted-foreground">
                  {count} active {count === 1 ? "service" : "services"}
                  {category.is_active && count === 0 ? " • hidden until a service is active" : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id={`category-active-${category.id}`}
                  checked={category.is_active}
                  onCheckedChange={(checked) => update(category.id, { is_active: checked })}
                />
                <Label htmlFor={`category-active-${category.id}`} className="text-xs">
                  Active
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id={`category-featured-${category.id}`}
                  checked={category.is_featured}
                  onCheckedChange={(checked) => update(category.id, { is_featured: checked })}
                />
                <Label htmlFor={`category-featured-${category.id}`} className="text-xs">
                  Main card on homepage
                </Label>
              </div>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${category.title} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${category.title} down`}
                  disabled={index === categories.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${category.title}`}
                  onClick={() => openDialog(category)}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit category" : "Add category"}</DialogTitle>
            <DialogDescription>Shown to customers on the homepage and while booking.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category-title">Title</Label>
              <Input
                id="category-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-description">Short description</Label>
              <Input
                id="category-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-note">Closing note (optional)</Label>
              <Input id="category-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category-theme">Card colour</Label>
                <Select value={form.theme} onValueChange={(theme) => setForm({ ...form, theme })}>
                  <SelectTrigger id="category-theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_THEMES.map((theme) => (
                      <SelectItem key={theme} value={theme}>
                        {THEME_LABELS[theme]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category-icon">Icon Name (Lucide)</Label>
                <Input id="category-icon" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {editing ? "Update" : "Add"} category
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
