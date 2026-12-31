import { Button } from "@/components/ui/button";
import { Menu, X, LogOut, User, UserCog, Settings, Users, Crown } from "lucide-react";
import { useState } from "react";
import { Link } from "@/lib/router-compat";
import mangalHandsLogo from "@/assets/mangal-hands-logo.png.asset.json";
import { useAuth } from "@/contexts/AuthContext";
import { visibleEmail } from "@/lib/profile";
import { useUserRole } from "@/hooks/useUserRole";
import { useMembership } from "@/hooks/useMembership";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { hasFullDashboard, staffRoleLabel, staffRoleQuery } from "@/lib/staff";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { role, hasRole, loading: roleLoading } = useUserRole();
  const { isPro } = useMembership();
  const { data: staffRole } = useQuery(staffRoleQuery(user?.id));
  // Staff with a limited role open the same dashboard, cut down to their work.
  const limitedStaff = !!staffRole && !hasFullDashboard(staffRole) && !hasRole('admin');
  const { toast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    setIsMenuOpen(false);
    toast({
      title: "Signed out",
      description: "You have been signed out successfully.",
    });
  };

  return (
    <header className="bg-background border-b border-border sticky top-0 z-50 backdrop-blur-xs bg-background/95">
      <div className="container mx-auto px-4 py-2.5 sm:py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <Link to="/" className="flex items-center space-x-2">
              <img
                src={mangalHandsLogo.url}
                alt="Mangal Hands logo"
                className="size-9 rounded-lg object-contain shrink-0 sm:size-11"
              />
              <div className="flex flex-col">
                <span className="text-lg font-heading font-bold leading-tight sm:text-2xl">
                  <span className="text-primary">Mangal</span>
                  <span className="text-accent"> Hands</span>
                </span>
                <span className="text-xs italic text-foreground tracking-tight sm:text-sm">
                  Trusted Services
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/about" className="font-body text-foreground hover:text-primary transition-colors">
              About Us
            </Link>
            <a href="/#services" className="font-body text-foreground hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>
              Services
            </a>
            <Link to="/blog" className="font-body text-foreground hover:text-primary transition-colors">
              Blog
            </Link>
            <a href="#contact" className="font-body text-foreground hover:text-primary transition-colors">
              Contact
            </a>
            {(!user || (!roleLoading && !hasRole('provider') && !hasRole('admin'))) && (
              <Link to="/provider/register" className="font-body text-foreground hover:text-primary transition-colors">
                Become a Provider
              </Link>
            )}
          </nav>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="font-body flex items-center space-x-2">
                      <User className="w-4 h-4" />
                      <span>Account</span>
                      {isPro && (
                        <Badge className="ml-1 bg-linear-to-r from-primary to-accent text-primary-foreground px-2 py-0.5 text-xs">
                          <Crown className="w-3 h-3 mr-1" />
                          PRO
                        </Badge>
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                     <DropdownMenuContent align="end" className="w-56 bg-background/95 backdrop-blur-xs border shadow-lg">
                       <DropdownMenuLabel className="font-body">
                         {visibleEmail(user.email) ?? "Phone account"}
                       </DropdownMenuLabel>
                       <DropdownMenuSeparator />
                       
                       {/* Role-based dashboard links */}
                       {hasRole('admin') && (
                         <DropdownMenuItem asChild className="font-body cursor-pointer">
                           <Link to="/admin" className="flex items-center">
                             <Users className="w-4 h-4 mr-2" />
                             Admin Dashboard
                           </Link>
                         </DropdownMenuItem>
                       )}
                       {limitedStaff && (
                         <DropdownMenuItem asChild className="font-body cursor-pointer">
                           <Link to="/admin" className="flex items-center">
                             <Users className="w-4 h-4 mr-2" />
                             {staffRoleLabel(staffRole)} Dashboard
                           </Link>
                         </DropdownMenuItem>
                       )}
                       
                        {hasRole('provider') && !hasRole('admin') && (
                          <DropdownMenuItem asChild className="font-body cursor-pointer">
                            <Link to="/provider" className="flex items-center">
                              <Settings className="w-4 h-4 mr-2" />
                              Provider Dashboard
                            </Link>
                          </DropdownMenuItem>
                        )}
                       
                       <DropdownMenuItem asChild className="font-body cursor-pointer">
                         <Link to="/profile" className="flex items-center">
                           <UserCog className="w-4 h-4 mr-2" />
                           My Profile
                         </Link>
                       </DropdownMenuItem>

                       <DropdownMenuItem asChild className="font-body cursor-pointer">
                         <Link to="/dashboard" className="flex items-center">
                           <User className="w-4 h-4 mr-2" />
                           My Bookings
                         </Link>
                       </DropdownMenuItem>
                       
                       <DropdownMenuSeparator />
                       <DropdownMenuItem onClick={handleSignOut} className="font-body cursor-pointer">
                         <LogOut className="w-4 h-4 mr-2" />
                         Sign out
                     </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Link to="/book-service">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-body">
                    Book Service
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" className="font-body">
                    Login
                  </Button>
                </Link>
                <Link to="/login">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-body">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden flex size-11 items-center justify-center -mr-2"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-border">
            <nav className="flex flex-col space-y-4 mt-4">
              <Link to="/about" className="font-body text-foreground hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>
                About Us
              </Link>
              <a href="/#services" className="font-body text-foreground hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>
                Services
              </a>
              <Link to="/blog" className="font-body text-foreground hover:text-primary transition-colors">
                Blog
              </Link>
              <a href="#contact" className="font-body text-foreground hover:text-primary transition-colors">
                Contact
              </a>
              {(!user || (!roleLoading && !hasRole('provider') && !hasRole('admin'))) && (
                <Link to="/provider/register" className="font-body text-foreground hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>
                  Become a Provider
                </Link>
              )}
              <div className="flex flex-col space-y-2 pt-4">
                {user ? (
                  <>
                     <div className="px-3 py-2 text-sm font-body text-muted-foreground border-b border-border">
                       {visibleEmail(user.email) ?? "Phone account"}
                     </div>
                     
                     {/* Role-based dashboard links */}
                     {hasRole('admin') && (
                       <Link to="/admin" className="w-full" onClick={() => setIsMenuOpen(false)}>
                         <Button variant="ghost" className="font-body justify-start w-full">
                           <Users className="w-4 h-4 mr-2" />
                           Admin Dashboard
                         </Button>
                       </Link>
                     )}
                     {limitedStaff && (
                       <Link to="/admin" className="w-full" onClick={() => setIsMenuOpen(false)}>
                         <Button variant="ghost" className="font-body justify-start w-full">
                           <Users className="w-4 h-4 mr-2" />
                           {staffRoleLabel(staffRole)} Dashboard
                         </Button>
                       </Link>
                     )}
                     
                      {hasRole('provider') && !hasRole('admin') && (
                        <Link to="/provider" className="w-full" onClick={() => setIsMenuOpen(false)}>
                          <Button variant="ghost" className="font-body justify-start w-full">
                            <Settings className="w-4 h-4 mr-2" />
                            Provider Dashboard
                          </Button>
                        </Link>
                      )}
                     
                     <Link to="/profile" className="w-full" onClick={() => setIsMenuOpen(false)}>
                       <Button variant="ghost" className="font-body justify-start w-full">
                         <UserCog className="w-4 h-4 mr-2" />
                         My Profile
                       </Button>
                     </Link>

                     <Link to="/dashboard" className="w-full" onClick={() => setIsMenuOpen(false)}>
                       <Button variant="ghost" className="font-body justify-start w-full">
                         <User className="w-4 h-4 mr-2" />
                         My Bookings
                       </Button>
                     </Link>
                    <Link to="/book-service" className="w-full" onClick={() => setIsMenuOpen(false)}>
                      <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-body justify-start w-full">
                        Book Service
                      </Button>
                    </Link>
                    <Button variant="ghost" className="font-body justify-start" onClick={handleSignOut}>
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="w-full" onClick={() => setIsMenuOpen(false)}>
                      <Button variant="ghost" className="font-body justify-start w-full">
                        Login
                      </Button>
                    </Link>
                    <Link to="/login" className="w-full" onClick={() => setIsMenuOpen(false)}>
                      <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-body justify-start w-full">
                        Get Started
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;