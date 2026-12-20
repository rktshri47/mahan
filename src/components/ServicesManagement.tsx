import { Layers, Grid3x3 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ServiceManagement } from './ServiceManagement';
import { SubServiceManagement } from './SubServiceManagement';

export default function ServicesManagement() {
  return (
    <Tabs defaultValue="services" className="space-y-6">
      <TabsList className="grid w-full max-w-md grid-cols-2">
        <TabsTrigger value="services" className="flex items-center gap-2">
          <Layers className="h-4 w-4" />
          <span>Services</span>
        </TabsTrigger>
        <TabsTrigger value="sub-services" className="flex items-center gap-2">
          <Grid3x3 className="h-4 w-4" />
          <span>Sub-Services</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="services" className="space-y-4">
        <ServiceManagement />
      </TabsContent>

      <TabsContent value="sub-services" className="space-y-4">
        <SubServiceManagement />
      </TabsContent>
    </Tabs>
  );
}
