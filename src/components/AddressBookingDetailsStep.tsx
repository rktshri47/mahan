import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, Clock, MapPin, Wrench, User, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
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
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import AddressSelector from "./AddressSelector";
import { useQuery } from "@tanstack/react-query";
import { Input as TextInput } from "@/components/ui/input";
import { PIN_CODE_PATTERN, activeCitiesQuery, findServiceCity, type AddressDetails } from "@/lib/service-cities";
import { AddressManager } from "./AddressManager";
import { TimeSlotPicker } from "./booking/TimeSlotPicker";

const FormSchema = z.object({
  date: z.date({
    error: "Please select a preferred date",
  }),
  timeSlot: z.string().min(1, "Please select a time slot"),
  address: z.string().min(5, "Please provide your full address"),
  city: z.string().trim().min(2, "Please enter your city"),
  state: z.string().trim().min(2, "Please enter your state"),
  pincode: z.string().trim().regex(PIN_CODE_PATTERN, "Enter a 6-digit PIN code"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").regex(/^[0-9+\s-()]+$/, "Invalid phone number format"),
  requirements: z.string().optional(),
});

interface AddressBookingDetailsStepProps {
  serviceDetails?: any;
  subServiceDetails?: any;
  onFormSubmit: (formData: any) => void;
  onBack: () => void;
}

interface AddressData {
  text: string;
  coordinates?: { lat: number; lng: number } | undefined;
}

const AddressBookingDetailsStep = ({ 
  serviceDetails, 
  subServiceDetails, 
  onFormSubmit, 
  onBack 
}: AddressBookingDetailsStepProps) => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [addressData, setAddressData] = useState<AddressData | null>(null);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [autoFilledPhone, setAutoFilledPhone] = useState(false);
  const [autoFilledAddress, setAutoFilledAddress] = useState(false);
  
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      phone: profile?.phone || "",
      city: "",
      state: "",
      pincode: "",
    },
  });
  const { data: activeCities = [] } = useQuery(activeCitiesQuery);
  const enteredCity = form.watch("city");
  const outsideServedCities =
    activeCities.length > 0 && (enteredCity ?? "").trim().length >= 2 && !findServiceCity(activeCities, enteredCity);

  /** Fills City, State and PIN code from the chosen address; a different address without them clears the fields. */
  const applyAddressDetails = (address: string, details: AddressDetails | undefined) => {
    if (!details?.city && address === form.getValues("address")) return;
    form.setValue("city", details?.city ?? "");
    form.setValue("state", details?.state ?? "");
    form.setValue("pincode", details?.postal_code ?? "");
  };

  // Phase 3: Auto-fill phone number when profile loads
  useEffect(() => {
    if (profile?.phone && !form.getValues('phone')) {
      form.setValue('phone', profile.phone);
      setAutoFilledPhone(true);
    }
  }, [profile?.phone]);

  // Phase 2: Auto-select default or only address
  useEffect(() => {
    const fetchAndSelectDefaultAddress = async () => {
      if (!user) return;
      
      const { data: addresses, error } = await supabase
        .from('user_addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });
      
      if (error || !addresses || addresses.length === 0) return;
      
      // Select default address or the only address available
      const defaultAddress = addresses.find(addr => addr.is_default) || 
                            (addresses.length === 1 ? addresses[0] : null);
      
      if (defaultAddress && !form.getValues('address')) {
        const addressInfo = {
          text: defaultAddress.address_text,
          coordinates: defaultAddress.latitude && defaultAddress.longitude
            ? { lat: Number(defaultAddress.latitude), lng: Number(defaultAddress.longitude) }
            : undefined
        };
        
        applyAddressDetails(defaultAddress.address_text, {
          city: defaultAddress.city,
          state: defaultAddress.state,
          postal_code: defaultAddress.postal_code,
        });
        form.setValue('address', defaultAddress.address_text);
        setAddressData(addressInfo);
        setAutoFilledAddress(true);
        
        // Phase 5: Show toast notification
        toast({
          title: "Address loaded",
          description: addresses.length === 1 
            ? "Your saved address has been automatically selected."
            : "Your default address has been selected.",
        });
      }
    };
    
    fetchAndSelectDefaultAddress();
  }, [user]);

  const onSubmit = async (values: z.infer<typeof FormSchema>) => {
    // Include address coordinates in the form data
    onFormSubmit({
      ...values,
      addressCoordinates: addressData?.coordinates
    });
  };

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
          Address & <span className="text-primary">Booking Details</span>
        </h1>
        <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
          Tell us where and when you need the service
        </p>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card className="shadow-card">
          <CardHeader className="text-center">
            <CardDescription className="font-body text-muted-foreground">
              Provide your service location and preferred timing
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Date and Time Selection - Now First */}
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
                        <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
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
                              onSelect={(date) => {
                                field.onChange(date);
                                setDatePopoverOpen(false); // Phase 1: Auto-close after selection
                              }}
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
                      <FormItem className="md:col-span-2">
                        <FormControl>
                          <TimeSlotPicker
                            value={field.value}
                            onChange={field.onChange}
                            selectedDate={form.watch("date")}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                 </div>

                {/* Address - Now Second */}
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 font-body">
                        <MapPin className="w-4 h-4 text-primary" />
                        Service Address
                        {autoFilledAddress && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            Auto-selected ✓
                          </Badge>
                        )}
                      </FormLabel>
                      {user ? (
                        <AddressManager
                          userId={user.id}
                          onSelectAddress={(address, details) => {
                            applyAddressDetails(address, details);
                            field.onChange(address);
                            setAddressData({ text: address });
                          }}
                          selectedAddress={field.value}
                        />
                      ) : (
                        <AddressSelector
                          selectedAddress={field.value}
                          onAddressSelect={(data) => {
                            field.onChange(data.text);
                            setAddressData(data);
                          }}
                        />
                      )}
                      {!user && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Or manually enter your address below
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* City, state and PIN code: filled from the address when known */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body">City</FormLabel>
                          <FormControl>
                            <TextInput placeholder="e.g. Lucknow" autoComplete="address-level2" maxLength={80} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="state"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body">State</FormLabel>
                          <FormControl>
                            <TextInput placeholder="e.g. Uttar Pradesh" autoComplete="address-level1" maxLength={80} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pincode"
                      render={({ field }) => (
                        <FormItem className="col-span-2 sm:col-span-1">
                          <FormLabel className="font-body">PIN code</FormLabel>
                          <FormControl>
                            <TextInput placeholder="6 digits" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  {outsideServedCities && (
                    <p className="text-xs text-muted-foreground">
                      We currently serve {activeCities.map((city) => city.name).join(", ")}. You can still book — our
                      team will confirm availability for your city.
                    </p>
                  )}
                </div>

                {/* Phone Number - Now Third, Auto-filled */}
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 font-body">
                        <Phone className="w-4 h-4 text-primary" />
                        Contact Phone Number
                        {autoFilledPhone && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            From Profile ✓
                          </Badge>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your mobile number for SMS updates"
                          className="font-body"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="font-body text-sm">
                        {profile?.phone 
                          ? "Your saved phone number. You can edit it if needed."
                          : "Required for booking confirmations and service updates via SMS."}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Additional Requirements - Now Last */}
                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body">Special Requirements (Optional)</FormLabel>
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

                {/* Navigation Buttons */}
                <div className="flex justify-between pt-4">
                  <Button type="button" variant="outline" onClick={onBack}>
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-body"
                  >
                    Continue to Provider Selection
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AddressBookingDetailsStep;