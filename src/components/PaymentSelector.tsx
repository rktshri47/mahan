import { useState } from "react";
import { CreditCard, Banknote, Smartphone, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  enabled: boolean;
  comingSoon?: boolean;
}

const paymentMethods: PaymentMethod[] = [
  {
    id: "cod",
    name: "Cash on Delivery",
    description: "Pay when the service is completed. No advance payment required.",
    icon: Banknote,
    enabled: true,
  },
  {
    id: "card",
    name: "Credit/Debit Card",
    description: "Pay securely with your credit or debit card online.",
    icon: CreditCard,
    enabled: false,
    comingSoon: true,
  },
  {
    id: "upi",
    name: "UPI / Digital Wallet",
    description: "Pay using UPI, PhonePe, GPay, or other digital wallets.",
    icon: Smartphone,
    enabled: false,
    comingSoon: true,
  },
];

interface PaymentSelectorProps {
  selectedPayment: string;
  onPaymentSelect: (paymentId: string) => void;
  totalAmount?: number;
}

const PaymentSelector = ({ 
  selectedPayment, 
  onPaymentSelect,
  totalAmount = 0
}: PaymentSelectorProps) => {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h3 className="text-xl font-heading font-semibold text-foreground mb-2">
          Choose Payment Method
        </h3>
        <p className="text-lg font-body text-muted-foreground">
          Select how you'd like to pay for your service
        </p>
        {totalAmount > 0 && (
          <div className="mt-4 p-4 bg-primary/5 rounded-lg border">
            <p className="text-lg font-semibold text-foreground">
              Total Amount: ₹{totalAmount.toLocaleString()}
            </p>
            <p className="text-sm text-muted-foreground">
              Final amount may vary based on actual service requirements
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-4">
        {paymentMethods.map((method) => {
          const IconComponent = method.icon;
          
          return (
            <Card 
              key={method.id}
              className={cn(
                "cursor-pointer transition-all duration-200",
                method.enabled 
                  ? "hover:shadow-md" 
                  : "opacity-60 cursor-not-allowed",
                selectedPayment === method.id && method.enabled
                  ? "ring-2 ring-primary bg-primary/5" 
                  : method.enabled 
                    ? "hover:border-primary/50"
                    : ""
              )}
              onClick={() => method.enabled && onPaymentSelect(method.id)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "p-3 rounded-lg",
                      method.enabled 
                        ? "bg-primary/10 text-primary" 
                        : "bg-muted text-muted-foreground"
                    )}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-heading font-semibold text-foreground">
                          {method.name}
                        </h4>
                        {method.comingSoon && (
                          <Badge variant="secondary" className="text-xs">
                            Coming Soon
                          </Badge>
                        )}
                        {method.id === "cod" && (
                          <Badge variant="default" className="text-xs">
                            Available Now
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {method.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedPayment === method.id && method.enabled && (
                      <CheckCircle className="w-6 h-6 text-primary" />
                    )}
                    {method.enabled && (
                      <Button 
                        variant={selectedPayment === method.id ? "default" : "outline"}
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPaymentSelect(method.id);
                        }}
                      >
                        {selectedPayment === method.id ? "Selected" : "Select"}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {selectedPayment === "cod" && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-green-800 mb-1">
                  Cash on Delivery Selected
                </h4>
                <p className="text-sm text-green-700">
                  • No advance payment required<br/>
                  • Pay directly to the service provider after work completion<br/>
                  • Receipt will be provided upon payment<br/>
                  • Please keep exact change ready if possible
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PaymentSelector;