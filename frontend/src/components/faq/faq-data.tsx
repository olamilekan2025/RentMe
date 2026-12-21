import Link from "next/link";
import type { ReactNode } from "react";

export interface FaqItem {
  question: string;
  answer: ReactNode;
}

export interface FaqCategory {
  id: string;
  label: string;
  items: FaqItem[];
}

const linkClass = "font-semibold text-blue-400 hover:text-blue-300";

export const faqCategories: FaqCategory[] = [
  {
    id: "general",
    label: "General Questions",
    items: [
      {
        question: "What is RentMe Osun?",
        answer:
          "RentMe Osun is a rental property marketplace designed to connect people searching for accommodation with landlords and property agents offering rental properties across Osun State.",
      },
      {
        question: "Where does RentMe Osun operate?",
        answer:
          "The platform focuses on rental property discovery across Osun State, Nigeria.",
      },
      {
        question: "Who can use RentMe Osun?",
        answer:
          "House seekers, landlords and property agents can use the platform through their respective account experiences — each role gets a dashboard suited to what it needs to do.",
      },
      {
        question: "Is RentMe Osun a property owner?",
        answer:
          "No. RentMe Osun is a digital marketplace — we connect renters with the landlords and agents who own or manage the properties. We don't own or directly manage every listed property.",
      },
    ],
  },
  {
    id: "seekers",
    label: "House Seekers",
    items: [
      {
        question: "How do I find a house on RentMe Osun?",
        answer:
          "Browse the Properties page to explore available listings. You can search by location, property type, budget and number of bedrooms, then sort the results to suit you.",
      },
      {
        question: "Do I need an account to browse properties?",
        answer:
          "No — property listings are publicly browsable, so you can explore homes without registering. An account is only needed for actions like saving properties or sending enquiries.",
      },
      {
        question: "How can I save a property?",
        answer:
          "Registered house seekers can save properties they're interested in and find them again later from their Saved Properties page in the dashboard.",
      },
      {
        question: "How do I enquire about a property?",
        answer:
          "Open a property listing and use the enquiry form to send a message to the landlord or agent managing it. You'll need to be logged in to submit an enquiry.",
      },
      {
        question: "Does RentMe Osun guarantee that a property is available?",
        answer:
          "No. Listings reflect what providers have published — availability and terms can change. Always confirm current availability and all rental terms with the responsible landlord or agent before making a decision.",
      },
      {
        question: "Can I inspect a property before renting?",
        answer:
          "Yes — we strongly recommend arranging a viewing with the listing's representative before paying or signing anything. Inspections are arranged directly with the landlord or agent.",
      },
    ],
  },
  {
    id: "landlords",
    label: "Landlords",
    items: [
      {
        question: "How can I register as a landlord?",
        answer: (
          <>
            Start at the{" "}
            <Link href="/register/landlord" className={linkClass}>
              landlord registration
            </Link>{" "}
            page. Landlord accounts go through an application review before
            they get full access to listing tools.
          </>
        ),
      },
      {
        question: "Can I list multiple properties?",
        answer:
          "Yes — once your landlord account is approved, you can create and manage property listings from your landlord dashboard.",
      },
      {
        question: "Can I manage my property listings?",
        answer:
          "Yes. The landlord dashboard lets you view, update and manage the properties you've listed, including their availability status.",
      },
      {
        question: "Do landlords need verification?",
        answer:
          "Landlord accounts are reviewed by the platform team before restricted features are unlocked — verification is a review process, not automatic approval.",
      },
    ],
  },
  {
    id: "agents",
    label: "Property Agents",
    items: [
      {
        question: "How do I register as an agent?",
        answer: (
          <>
            Apply through the{" "}
            <Link href="/register/agent" className={linkClass}>
              agent registration
            </Link>{" "}
            page. Agent applications are reviewed by the platform team, and
            you may be asked to submit identity documents for verification.
          </>
        ),
      },
      {
        question: "Can agents list properties?",
        answer:
          "Yes — approved agents can create and manage listings from the agent dashboard. Agents whose applications are still under review have limited access until approval.",
      },
      {
        question: "Can agents manage enquiries?",
        answer:
          "Yes. Agents have an enquiries dashboard where they can view and update the status of enquiries received on their listings.",
      },
      {
        question: "How are agent commissions determined?",
        answer:
          "Commission arrangements are configured by the platform administrator for each agent — refer to your assigned arrangement and deal records in your commissions dashboard. There is no single universal commission rate.",
      },
    ],
  },
  {
    id: "accounts",
    label: "Accounts & Security",
    items: [
      {
        question: "Why does my account need approval?",
        answer:
          "Landlord and agent accounts go through administrative review before accessing restricted features like listing properties. This helps keep the marketplace trustworthy for everyone.",
      },
      {
        question: "What happens if my application is rejected?",
        answer:
          "If your application isn't approved, review any feedback provided and you can update your details and resubmit through your verification workspace.",
      },
      {
        question: "Can I change my account information?",
        answer:
          "Yes — depending on your role, you can update profile details and, for agents, resubmit verification documents from your dashboard.",
      },
      {
        question: "What should I do if I forget my password?",
        answer: (
          <>
            Use the{" "}
            <Link href="/forgot-password" className={linkClass}>
              password reset
            </Link>{" "}
            page to receive a reset link by email.
          </>
        ),
      },
      {
        question: "How does RentMe Osun protect my information?",
        answer:
          "We use authenticated sessions with secure tokens, role-based access so users only see what their account allows, and we don't expose private documents or identity data publicly.",
      },
    ],
  },
  {
    id: "trust",
    label: "Trust & Safety",
    items: [
      {
        question: "Are all properties verified?",
        answer:
          "No — not every property is verified. Review listing details carefully, confirm the person has the authority to let the property, inspect it in person, and verify all rental terms before paying anything.",
      },
      {
        question: "How can I report a suspicious listing?",
        answer: (
          <>
            If you spot something suspicious, let us know through the{" "}
            <Link href="/contact" className={linkClass}>
              Contact page
            </Link>{" "}
            with the listing details and what concerned you.
          </>
        ),
      },
      {
        question: "Should I pay before inspecting a property?",
        answer:
          "Exercise caution. Inspect the property first, meet the landlord or agent in person where possible, and independently confirm the identity and authority of anyone receiving payment before transferring money.",
      },
      {
        question: "What should I do if I encounter a suspicious landlord or agent?",
        answer:
          "Don't send money or share sensitive information until you've verified their details. You can also reach the platform through the Contact page so we can look into it.",
      },
    ],
  },
  {
    id: "support",
    label: "Support",
    items: [
      {
        question: "How can I contact RentMe Osun?",
        answer: (
          <>
            Visit the{" "}
            <Link href="/contact" className={linkClass}>
              Contact page
            </Link>{" "}
            to send us a message, or check the FAQ first — your question may
            already be answered here.
          </>
        ),
      },
      {
        question: "What should I include when requesting support?",
        answer:
          "Include your account email, the relevant property listing or page, and a clear description of the issue. Never include passwords, OTPs or financial credentials in your message.",
      },
    ],
  },
];

export const allFaqItems: Array<
  FaqItem & { categoryId: string; categoryLabel: string }
> = faqCategories.flatMap((category) =>
  category.items.map((item) => ({
    ...item,
    categoryId: category.id,
    categoryLabel: category.label,
  }))
);
