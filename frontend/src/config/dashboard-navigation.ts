
import {
  Home,
  Users,
  UserRound,
  Building2,
  Search,
  Heart,
  FileText,
  ShieldCheck,
  BriefcaseBusiness,
  MapPin,
  CalendarDays,
  CreditCard,
  Wallet,
  Receipt,
  Wrench,
  BarChart3,
  Star,
  Bell,
  LifeBuoy,
  Settings,
  ClipboardList,
  AlertTriangle,
  MessageSquare,
  TrendingUp,
  Activity,
  UserCog,
  Landmark,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/context/auth-context";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface DashboardNavGroup {
  title: string;
  items: DashboardNavItem[];
}

export const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Administrator",
  LANDLORD: "Landlord",
  AGENT: "Real Estate Agent",
  USER: "House Seeker",
};

export const dashboardNavigation: Record<
  UserRole,
  DashboardNavGroup[]
> = {
  // ==========================================
  // SUPER ADMIN
  // ==========================================
  SUPER_ADMIN: [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard/admin",
          icon: Home,
        },
      ],
    },
    {
      title: "User Management",
      items: [
        {
          label: "All Users",
          href: "/dashboard/admin/users",
          icon: Users,
        },
        {
          label: "Landlords",
          href: "/dashboard/admin/landlords",
          icon: Building2,
        },
        {
          label: "Agents",
          href: "/dashboard/admin/agents",
          icon: BriefcaseBusiness,
        },
        {
          label: "House Seekers",
          href: "/dashboard/admin/house-seekers",
          icon: UserRound,
        },
      ],
    },
    {
      title: "Applications & Verification",
      items: [
        {
          label: "Applications",
          href: "/dashboard/admin/applications",
          icon: ClipboardList,
        },
        {
          label: "Verification Centre",
          href: "/dashboard/admin/verifications",
          icon: ShieldCheck,
        },
      ],
    },
    {
      title: "Property Management",
      items: [
        {
          label: "Properties",
          href: "/dashboard/admin/properties",
          icon: Building2,
        },
        {
          label: "Property Reports",
          href: "/dashboard/admin/property-reports",
          icon: FileText,
        },
      ],
    },
    {
      title: "Safety & Moderation",
      items: [
        {
          label: "Fraud Reports",
          href: "/dashboard/admin/fraud-reports",
          icon: AlertTriangle,
        },
        {
          label: "Reviews & Ratings",
          href: "/dashboard/admin/reviews",
          icon: Star,
        },
      ],
    },
    {
      title: "Platform Operations",
      items: [
        {
          label: "Enquiries",
          href: "/dashboard/admin/enquiries",
          icon: MessageSquare,
        },
        {
          label: "Transactions",
          href: "/dashboard/admin/transactions",
          icon: CreditCard,
        },
        {
          label: "Revenue",
          href: "/dashboard/admin/revenue",
          icon: TrendingUp,
        },
        {
          label: "Subscriptions",
          href: "/dashboard/admin/subscriptions",
          icon: Wallet,
        },
        {
          label: "Notifications",
          href: "/dashboard/admin/notifications",
          icon: Bell,
        },
        {
          label: "Support Centre",
          href: "/dashboard/admin/support",
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: "Insights",
      items: [
        {
          label: "Reports & Analytics",
          href: "/dashboard/admin/analytics",
          icon: BarChart3,
        },
        {
          label: "Activity Logs",
          href: "/dashboard/admin/activity-logs",
          icon: Activity,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          label: "Settings",
          href: "/dashboard/admin/settings",
          icon: Settings,
        },
        {
          label: "Profile",
          href: "/dashboard/admin/profile",
          icon: UserCog,
        },
      ],
    },
  ],

  // ==========================================
  // LANDLORD
  // ==========================================
  LANDLORD: [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard/landlord",
          icon: Home,
        },
      ],
    },
    {
      title: "Properties",
      items: [
        {
          label: "My Properties",
          href: "/dashboard/landlord/properties",
          icon: Building2,
        },
        {
          label: "Add Property",
          href: "/dashboard/landlord/properties/new",
          icon: FileText,
        },
        {
          label: "Apartments / Units",
          href: "/dashboard/landlord/units",
          icon: Landmark,
        },
        {
          label: "Availability",
          href: "/dashboard/landlord/availability",
          icon: MapPin,
        },
      ],
    },
    {
      title: "Communication",
      items: [
        {
          label: "Enquiries",
          href: "/dashboard/landlord/enquiries",
          icon: MessageSquare,
        },
        {
          label: "Bookings / Inspections",
          href: "/dashboard/landlord/inspections",
          icon: CalendarDays,
        },
      ],
    },
    {
      title: "Tenancy Management",
      items: [
        {
          label: "Tenants",
          href: "/dashboard/landlord/tenants",
          icon: Users,
        },
        {
          label: "Rental Agreements",
          href: "/dashboard/landlord/agreements",
          icon: FileText,
        },
      ],
    },
    {
      title: "Finance",
      items: [
        {
          label: "Rent Payments",
          href: "/dashboard/landlord/payments",
          icon: CreditCard,
        },
        {
          label: "Outstanding Rent",
          href: "/dashboard/landlord/outstanding",
          icon: Wallet,
        },
        {
          label: "Expenses",
          href: "/dashboard/landlord/expenses",
          icon: Receipt,
        },
        {
          label: "Financial Reports",
          href: "/dashboard/landlord/reports",
          icon: BarChart3,
        },
      ],
    },
    {
      title: "Property Services",
      items: [
        {
          label: "Maintenance",
          href: "/dashboard/landlord/maintenance",
          icon: Wrench,
        },
        {
          label: "Reviews",
          href: "/dashboard/landlord/reviews",
          icon: Star,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          label: "Verification",
          href: "/dashboard/verification",
          icon: ShieldCheck,
        },
        {
          label: "Notifications",
          href: "/dashboard/landlord/notifications",
          icon: Bell,
        },
        {
          label: "Support",
          href: "/dashboard/landlord/support",
          icon: LifeBuoy,
        },
        {
          label: "Settings",
          href: "/dashboard/landlord/settings",
          icon: Settings,
        },
        {
          label: "Profile",
          href: "/dashboard/landlord/profile",
          icon: UserCog,
        },
      ],
    },
  ],

  // ==========================================
  // AGENT
  // ==========================================
  AGENT: [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard/agent",
          icon: Home,
        },
      ],
    },
    {
      title: "Listings",
      items: [
        {
          label: "My Listings",
          href: "/dashboard/agent/listings",
          icon: Building2,
        },
        {
          label: "Add Property",
          href: "/dashboard/agent/properties/new",
          icon: FileText,
        },
        {
          label: "Property Availability",
          href: "/dashboard/agent/availability",
          icon: MapPin,
        },
      ],
    },
    {
      title: "Client Management",
      items: [
        {
          label: "Clients",
          href: "/dashboard/agent/clients",
          icon: Users,
        },
        {
          label: "Enquiries",
          href: "/dashboard/agent/enquiries",
          icon: MessageSquare,
        },
        {
          label: "Inspections",
          href: "/dashboard/agent/inspections",
          icon: CalendarDays,
        },
      ],
    },
    {
      title: "Business",
      items: [
        {
          label: "Deals / Transactions",
          href: "/dashboard/agent/deals",
          icon: BriefcaseBusiness,
        },
        {
          label: "Commissions",
          href: "/dashboard/agent/commissions",
          icon: Wallet,
        },
        {
          label: "Reviews",
          href: "/dashboard/agent/reviews",
          icon: Star,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          label: "Verification",
          href: "/dashboard/agent/verification",
          icon: ShieldCheck,
        },
        {
          label: "Agency Information",
          href: "/dashboard/agent/agency",
          icon: Building2,
        },
        {
          label: "Notifications",
          href: "/dashboard/agent/notifications",
          icon: Bell,
        },
        {
          label: "Support",
          href: "/dashboard/agent/support",
          icon: LifeBuoy,
        },
        {
          label: "Settings",
          href: "/dashboard/agent/settings",
          icon: Settings,
        },
        {
          label: "Profile",
          href: "/dashboard/agent/profile",
          icon: UserCog,
        },
      ],
    },
  ],

  // ==========================================
  // HOUSE SEEKER
  // ==========================================
  USER: [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard/user",
          icon: Home,
        },
      ],
    },
    {
      title: "Discover",
      items: [
        {
          label: "Browse Properties",
         href: "/properties",
          icon: Search,
        },
        {
          label: "Saved Properties",
          href: "/dashboard/user/saved",
          icon: Heart,
        },
      ],
    },
    {
      title: "My Activity",
      items: [
        {
          label: "My Enquiries",
          href: "/dashboard/user/enquiries",
          icon: MessageSquare,
        },
        {
          label: "My Inspections",
          href: "/dashboard/user/inspections",
          icon: CalendarDays,
        },
        {
          label: "Rental Applications",
          href: "/dashboard/user/applications",
          icon: ClipboardList,
        },
      ],
    },
    {
      title: "My Rentals",
      items: [
        {
          label: "My Rentals",
          href: "/dashboard/user/rentals",
          icon: Building2,
        },
        {
          label: "Payment History",
          href: "/dashboard/user/payments",
          icon: CreditCard,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          label: "Reviews",
          href: "/dashboard/user/reviews",
          icon: Star,
        },
        {
          label: "Notifications",
          href: "/dashboard/user/notifications",
          icon: Bell,
        },
        {
          label: "Support Centre",
          href: "/dashboard/user/support",
          icon: LifeBuoy,
        },
        {
          label: "Profile",
          href: "/dashboard/user/profile",
          icon: UserCog,
        },
        {
          label: "Settings",
          href: "/dashboard/user/settings",
          icon: Settings,
        },
      ],
    },
  ],
};
