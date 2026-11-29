"use client";

import { createContext, useContext, useMemo } from "react";
import { dictionaries, makeT, type Locale } from "./dictionaries";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useT() {
  const locale = useLocale();
  return useMemo(() => makeT(dictionaries[locale]), [locale]);
}
