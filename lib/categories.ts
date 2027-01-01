import { Briefcase, Dumbbell, Landmark, Music, PartyPopper, Theater } from "lucide-react";

// The keys match the check on events.category.
export const CATEGORIES = {
  concert: { label: "Concerts", Icon: Music },
  festival: { label: "Festivals", Icon: PartyPopper },
  arts: { label: "Theatre and comedy", Icon: Theater },
  sports: { label: "Sports", Icon: Dumbbell },
  exhibition: { label: "Exhibitions", Icon: Landmark },
  business: { label: "Business", Icon: Briefcase },
};
