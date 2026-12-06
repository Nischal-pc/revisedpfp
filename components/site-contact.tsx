"use client";

import { createContext, useContext } from "react";
import { company } from "@/lib/site-data";
import type { PublicContact } from "@/lib/site-content-merge";

/*
 * Live phone numbers, email and hours for components that run in the browser (header, chat).
 * The root layout reads them from the database and provides them; without a provider (tests,
 * error pages) the defaults are used, so these components never break.
 */
const DEFAULTS: PublicContact = {
  phone: company.phone, phoneHref: company.phoneHref, emergencyPhone: company.emergencyPhone, emergencyPhoneHref: company.emergencyPhoneHref,
  email: company.email, emailHref: company.emailHref, hours: company.hours, responseTime: company.responseTime,
};
const Ctx = createContext<PublicContact>(DEFAULTS);

export function SiteContactProvider({ value, children }: { value: PublicContact; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSiteContact = () => useContext(Ctx);

/** The full company object with live contact fields, for client components that already use `company`. */
export function useLiveCompany() {
  const live = useContext(Ctx);
  return { ...company, ...live };
}
