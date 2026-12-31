import { 
  BarChart3, 
  Building2, 
  Calendar, 
  Users, 
  Settings, 
  FileText, 
  TrendingUp, 
  Bell,
  IndianRupee,
  Wallet,
  ShieldCheck,
  CalendarClock
} from 'lucide-react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import mangalHandsLogo from '@/assets/mangal-hands-logo.png.asset.json';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";

interface AdminSidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  notificationCount?: number;
  /** Section ids this person may open; everything when left out. */
  sections?: string[];
  panelLabel?: string;
}

const navigationItems = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'providers', label: 'Providers', icon: Building2 },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'reschedules', label: 'Reschedule requests', icon: CalendarClock },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'services', label: 'Services', icon: Settings },
  { id: 'charges', label: 'Service Charges', icon: IndianRupee },
  { id: 'wallets', label: 'Wallets & Credits', icon: Wallet },
  { id: 'blog', label: 'Blog', icon: FileText },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings & Staff', icon: ShieldCheck },
];

const FULL_MENU = navigationItems.filter((item) => item.id !== 'reschedules').map((item) => item.id);

export function AdminSidebar({ activeSection, onSectionChange, notificationCount = 0, sections = FULL_MENU, panelLabel = 'Admin Panel' }: AdminSidebarProps) {
  const items = navigationItems.filter((item) => sections.includes(item.id));
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  const handleNavigation = (sectionId: string) => {
    onSectionChange(sectionId);
  };

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarContent>
        <div className="flex items-center gap-2.5 border-b border-border px-3 py-3">
          <img
            src={mangalHandsLogo.url}
            alt="Mangal Hands logo"
            className="h-8 w-8 rounded-md object-contain shrink-0"
          />
          {!collapsed && (
            <span className="font-heading text-base font-bold text-foreground truncate">
              Mangal Hands
            </span>
          )}
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className={collapsed ? 'opacity-0' : ''}>
            {panelLabel}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      onClick={() => handleNavigation(item.id)}
                      isActive={isActive}
                      {...(collapsed ? { tooltip: item.label } : {})}
                    >
                      <Icon className="h-4 w-4" />
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && item.id === 'notifications' && notificationCount > 0 && (
                        <Badge 
                          variant="outline" 
                          className="ml-auto bg-status-cancelled-bg text-status-cancelled text-xs px-1.5 py-0.5 min-w-0"
                        >
                          {notificationCount}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
