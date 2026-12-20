import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, Clock, Phone, Mail, User, Wrench, MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import AddressSelector from "./AddressSelector";

const timeSlots = [
  "9:00 AM - 11:00 AM",
  "11:00 AM - 1:00 PM", 
  "1:00 PM - 3:00 PM",
  "3:00 PM - 5:00 PM",
  "5:00 PM - 7:00 PM",
  "7:00 PM - 9:00 PM"
];

const FormSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  service: z.string().min(1, "Please select a service"),
  date: z.date({
    error: "Please select a preferred date",
  }),
  timeSlot: z.string().min(1, "Please select a time slot"),
  address: z.string().min(5, "Please provide your full address"),
  requirements: z.string().optional(),
});

interface BookingFormProps {
  selectedServiceId?: string;
  selectedSubServiceId?: string;
  selectedProviderId?: string;
  onFormSubmit?: (formData: any) => void;
}

const BookingForm = ({ selectedServiceId, selectedSubServiceId, selectedProviderId, onFormSubmit }: BookingFormProps) => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [serviceDetails, setServiceDetails] = useState<any>(null);
  const [subServiceDetails, setSubServiceDetails] = useState<any>(null);
  
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
  });

  // Fetch service and sub-service details
  useEffect(() => {
    const fetchDetails = async () => {
      if (selectedServiceId) {
        const { data } = await supabase
          .from('services')
          .select('*')
          .eq('id', selectedServiceId)
          .single();
        setServiceDetails(data);
        form.setValue("service", data?.name || "");
      }
      
      if (selectedSubServiceId) {
        const { data } = await supabase
          .from('sub_services')
          .select('*')
          .eq('id', selectedSubServiceId)
          .single();
        setSubServiceDetails(data);
      }
    };

    fetchDetails();
  }, [selectedServiceId, selectedSubServiceId, form]);

  // Auto-populate form for logged-in users
  useEffect(() => {
    if (user && profile) {
      form.setValue("name", profile.full_name || "");
      form.setValue("phone", profile.phone || "");
      form.setValue("email", user.email || "");
    }
  }, [user, profile, form]);

  const onSubmit = async (values: z.infer<typeof FormSchema>) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to continue with your booking.",
        variant: "destructive",
      });
      return;
    }

    // Pass form data to parent component instead of submitting directly
    if (onFormSubmit) {
      onFormSubmit(values);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-card">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-heading text-foreground flex items-center justify-center gap-2">
            <Wrench className="w-6 h-6 text-primary" />
            Book Your Service
          </CardTitle>
          <CardDescription className="font-body text-muted-foreground">
            Fill out the form below and we'll get back to you within 2 hours to confirm your appointment.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {/* User Info Display for Logged-in Users */}
          {user && profile && (
            <div className="mb-6 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-primary" />
                <span className="font-body text-sm text-muted-foreground">Booking for:</span>
              </div>
              <div className="text-foreground font-body">
                <p className="font-medium">{profile.full_name || "User"}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                {profile.phone && (
                  <p className="text-sm text-muted-foreground">{profile.phone}</p>
                )}
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Personal Information - Only for non-logged-in users */}
              {!user && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 font-body">
                            <User className="w-4 h-4 text-primary" />
                            Full Name
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your full name" className="font-body" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 font-body">
                            <Phone className="w-4 h-4 text-primary" />
                            Phone Number
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your phone number" className="font-body" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 font-body">
                          <Mail className="w-4 h-4 text-primary" />
                          Email Address
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your email address" 
                            className="font-body"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              {/* Service Display - Read Only */}
              {(serviceDetails || subServiceDetails) && (
                <div className="p-4 bg-primary/5 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <Wrench className="w-4 h-4 text-primary" />
                    <span className="font-body text-sm text-muted-foreground">Selected Service:</span>
                  </div>
                  <div className="text-foreground font-body">
                    <p className="font-medium">{subServiceDetails?.name || serviceDetails?.title}</p>
                    {serviceDetails && (
                      <p className="text-sm text-muted-foreground">Category: {serviceDetails.title}</p>
                    )}
                    {subServiceDetails && (
                      <div className="text-sm text-muted-foreground mt-1">
                        <p>Estimated Time: {subServiceDetails.estimated_time}</p>
                        <p>Price Range: {subServiceDetails.price_range}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Date and Time Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="flex items-center gap-2 font-body">
                        <CalendarIcon className="w-4 h-4 text-primary" />
                        Preferred Date
                      </FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-body",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-background border shadow-lg z-50" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                            className={cn("p-3 pointer-events-auto")}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="timeSlot"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 font-body">
                        <Clock className="w-4 h-4 text-primary" />
                        Preferred Time
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="font-body">
                            <SelectValue placeholder="Select time slot" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-background border shadow-lg z-50">
                          {timeSlots.map((slot) => (
                            <SelectItem key={slot} value={slot} className="font-body">
                              {slot}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Address */}
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 font-body">
                      <MapPin className="w-4 h-4 text-primary" />
                      Service Address
                    </FormLabel>
                    <AddressSelector
                      selectedAddress={field.value}
                      onAddressSelect={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Additional Requirements */}
              <FormField
                control={form.control}
                name="requirements"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-body">Additional Requirements (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Please describe any specific requirements, issues, or additional details about the service needed..."
                        className="font-body resize-none"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="font-body text-sm">
                      Help us serve you better by providing any specific details about your requirements.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <div className="pt-4">
                <Button 
                  type="submit" 
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-body text-lg h-12"
                >
                  Continue to Payment
                </Button>
                <p className="text-center text-sm font-body text-muted-foreground mt-3">
                  Review your details and proceed to payment to complete your booking.
                </p>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookingForm;