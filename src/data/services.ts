import { 
  Sparkles, 
  Wrench, 
  Zap, 
  Droplets, 
  Scissors, 
  Paintbrush, 
  Car, 
  Laptop,
  LucideIcon
} from "lucide-react";

export interface SubService {
  id: string;
  name: string;
  description: string;
  estimatedTime: string;
  price: string;
  popular?: boolean;
  emergency?: boolean;
}

export interface Service {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  price: string;
  popular?: boolean;
  subServices: SubService[];
}

export const services: Service[] = [
  {
    id: "house-cleaning",
    icon: Sparkles,
    title: "House Cleaning",
    description: "Professional deep cleaning and regular maintenance",
    price: "Starting from ₹299",
    popular: true,
    subServices: [
      {
        id: "deep-cleaning",
        name: "Deep Cleaning",
        description: "Complete house deep cleaning with bathroom, kitchen, and all rooms",
        estimatedTime: "3-4 hours",
        price: "₹799 - ₹1,299",
        popular: true
      },
      {
        id: "regular-cleaning",
        name: "Regular Cleaning",
        description: "Basic cleaning of rooms, dusting, and floor mopping",
        estimatedTime: "2-3 hours",
        price: "₹299 - ₹599"
      },
      {
        id: "bathroom-cleaning",
        name: "Bathroom Cleaning",
        description: "Deep cleaning of bathroom tiles, fixtures, and sanitization",
        estimatedTime: "1-2 hours",
        price: "₹199 - ₹399"
      },
      {
        id: "kitchen-cleaning",
        name: "Kitchen Cleaning",
        description: "Complete kitchen cleaning including appliances and chimney",
        estimatedTime: "2-3 hours",
        price: "₹399 - ₹799"
      }
    ]
  },
  {
    id: "plumbing",
    icon: Wrench,
    title: "Plumbing",
    description: "Expert plumbers for all your water and pipe needs",
    price: "Starting from ₹199",
    subServices: [
      {
        id: "pipe-repair",
        name: "Pipe Repair",
        description: "Fix leaking or burst pipes, pipe replacement",
        estimatedTime: "1-2 hours",
        price: "₹199 - ₹799",
        emergency: true
      },
      {
        id: "tap-faucet",
        name: "Tap & Faucet",
        description: "Tap installation, repair, and faucet replacement",
        estimatedTime: "30 min - 1 hour",
        price: "₹149 - ₹399"
      },
      {
        id: "toilet-repair",
        name: "Toilet Repair",
        description: "Toilet installation, flush repair, and seat replacement",
        estimatedTime: "1-2 hours",
        price: "₹299 - ₹899"
      },
      {
        id: "drainage-cleaning",
        name: "Drainage Cleaning",
        description: "Drain cleaning, blockage removal, and pipe unclogging",
        estimatedTime: "1-3 hours",
        price: "₹399 - ₹999",
        emergency: true
      }
    ]
  },
  {
    id: "electrical",
    icon: Zap,
    title: "Electrical",
    description: "Licensed electricians for safe installations and repairs",
    price: "Starting from ₹149",
    subServices: [
      {
        id: "wiring-repair",
        name: "Wiring & Repair",
        description: "Electrical wiring, circuit repair, and safety checks",
        estimatedTime: "2-4 hours",
        price: "₹399 - ₹1,299",
        emergency: true
      },
      {
        id: "switch-socket",
        name: "Switch & Socket",
        description: "Installation and repair of switches, sockets, and outlets",
        estimatedTime: "30 min - 1 hour",
        price: "₹149 - ₹299"
      },
      {
        id: "fan-light",
        name: "Fan & Light Installation",
        description: "Ceiling fan and light fixture installation and repair",
        estimatedTime: "1-2 hours",
        price: "₹199 - ₹599"
      },
      {
        id: "mcb-panel",
        name: "MCB & Panel",
        description: "MCB replacement, electrical panel upgrades",
        estimatedTime: "2-3 hours",
        price: "₹499 - ₹1,499"
      }
    ]
  },
  {
    id: "ac-repair",
    icon: Droplets,
    title: "AC Repair",
    description: "Fast AC repair and maintenance services",
    price: "Starting from ₹399",
    subServices: [
      {
        id: "ac-service",
        name: "AC Service & Cleaning",
        description: "Complete AC cleaning, gas refill, and maintenance",
        estimatedTime: "2-3 hours",
        price: "₹399 - ₹899",
        popular: true
      },
      {
        id: "ac-repair",
        name: "AC Repair",
        description: "AC not cooling, compressor issues, and electrical faults",
        estimatedTime: "2-4 hours",
        price: "₹599 - ₹1,999",
        emergency: true
      },
      {
        id: "ac-installation",
        name: "AC Installation",
        description: "New AC installation with piping and electrical setup",
        estimatedTime: "3-5 hours",
        price: "₹1,299 - ₹2,499"
      },
      {
        id: "ac-uninstall",
        name: "AC Uninstallation",
        description: "Safe AC removal and uninstallation",
        estimatedTime: "1-2 hours",
        price: "₹499 - ₹899"
      }
    ]
  },
  {
    id: "beauty-services",
    icon: Scissors,
    title: "Beauty Services",
    description: "Professional salon services at your doorstep",
    price: "Starting from ₹499",
    subServices: [
      {
        id: "haircut-styling",
        name: "Haircut & Styling",
        description: "Professional haircut, styling, and hair treatment",
        estimatedTime: "1-2 hours",
        price: "₹499 - ₹1,299",
        popular: true
      },
      {
        id: "facial-cleanup",
        name: "Facial & Cleanup",
        description: "Deep cleansing facial and skin cleanup treatments",
        estimatedTime: "1-1.5 hours",
        price: "₹699 - ₹1,499"
      },
      {
        id: "manicure-pedicure",
        name: "Manicure & Pedicure",
        description: "Complete nail care and grooming services",
        estimatedTime: "1-2 hours",
        price: "₹599 - ₹1,199"
      },
      {
        id: "waxing-threading",
        name: "Waxing & Threading",
        description: "Hair removal and eyebrow shaping services",
        estimatedTime: "1-2 hours",
        price: "₹299 - ₹899"
      }
    ]
  },
  {
    id: "painting",
    icon: Paintbrush,
    title: "Painting",
    description: "Expert painters for interior and exterior work",
    price: "Starting from ₹99/sqft",
    subServices: [
      {
        id: "interior-painting",
        name: "Interior Painting",
        description: "Room painting with premium paints and finish",
        estimatedTime: "1-3 days",
        price: "₹12 - ₹25/sqft",
        popular: true
      },
      {
        id: "exterior-painting",
        name: "Exterior Painting",
        description: "Building exterior painting with weather-resistant paints",
        estimatedTime: "2-5 days",
        price: "₹15 - ₹30/sqft"
      },
      {
        id: "texture-painting",
        name: "Texture Painting",
        description: "Decorative texture and pattern painting",
        estimatedTime: "1-2 days",
        price: "₹25 - ₹50/sqft"
      },
      {
        id: "wood-polish",
        name: "Wood Polishing",
        description: "Furniture and wooden surface polishing",
        estimatedTime: "1-2 days",
        price: "₹99 - ₹199/sqft"
      }
    ]
  },
  {
    id: "car-care",
    icon: Car,
    title: "Car Care",
    description: "Professional car cleaning and detailing",
    price: "Starting from ₹799",
    subServices: [
      {
        id: "car-wash",
        name: "Car Wash & Clean",
        description: "Exterior and interior car cleaning",
        estimatedTime: "2-3 hours",
        price: "₹799 - ₹1,299",
        popular: true
      },
      {
        id: "car-detailing",
        name: "Car Detailing",
        description: "Premium car detailing with wax and polish",
        estimatedTime: "4-6 hours",
        price: "₹1,999 - ₹3,499"
      },
      {
        id: "interior-cleaning",
        name: "Interior Deep Clean",
        description: "Dashboard, seats, and carpet deep cleaning",
        estimatedTime: "2-3 hours",
        price: "₹899 - ₹1,599"
      },
      {
        id: "engine-cleaning",
        name: "Engine Cleaning",
        description: "Engine bay cleaning and maintenance",
        estimatedTime: "1-2 hours",
        price: "₹599 - ₹999"
      }
    ]
  },
  {
    id: "tech-support",
    icon: Laptop,
    title: "Tech Support",
    description: "Computer and device repair services",
    price: "Starting from ₹299",
    subServices: [
      {
        id: "laptop-repair",
        name: "Laptop Repair",
        description: "Laptop hardware and software troubleshooting",
        estimatedTime: "2-4 hours",
        price: "₹499 - ₹1,999",
        popular: true
      },
      {
        id: "computer-setup",
        name: "Computer Setup",
        description: "Desktop assembly, OS installation, and setup",
        estimatedTime: "2-3 hours",
        price: "₹299 - ₹799"
      },
      {
        id: "data-recovery",
        name: "Data Recovery",
        description: "Recover lost data from hard drives and devices",
        estimatedTime: "4-24 hours",
        price: "₹999 - ₹2,999",
        emergency: true
      },
      {
        id: "network-setup",
        name: "Network Setup",
        description: "WiFi setup, router configuration, and networking",
        estimatedTime: "1-2 hours",
        price: "₹399 - ₹899"
      }
    ]
  }
];