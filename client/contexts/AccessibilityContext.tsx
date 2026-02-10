"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  type A11yProfileId,
  getDefaultA11yProfile,
  isA11yProfileId,
  A11Y_PROFILE_IDS,
} from "@shared/accessibility";
import { defaultCountry } from "@shared/i18n-config";

const STORAGE_KEY = "calcify-a11y";

const CONTRAST_VALUES = ["default", "high", "bw"] as const;
const FONT_SCALE_VALUES = ["default", "large", "xlarge"] as const;

type Stored = {
  enabled?: boolean;
  profile?: string;
  contrast?: (typeof CONTRAST_VALUES)[number];
  motion?: "reduce" | "default";
  fontScale?: (typeof FONT_SCALE_VALUES)[number];
};

function readStored(): Stored {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Stored;
    return {
      enabled: parsed.enabled,
      profile: parsed.profile && isA11yProfileId(parsed.profile) ? parsed.profile : undefined,
      contrast: CONTRAST_VALUES.includes(parsed.contrast as (typeof CONTRAST_VALUES)[number])
        ? (parsed.contrast as (typeof CONTRAST_VALUES)[number])
        : undefined,
      motion: parsed.motion,
      fontScale: FONT_SCALE_VALUES.includes(parsed.fontScale as (typeof FONT_SCALE_VALUES)[number])
        ? (parsed.fontScale as (typeof FONT_SCALE_VALUES)[number])
        : undefined,
    };
  } catch {
    return {};
  }
}

function writeStored(value: Stored) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // ignore
  }
}

type AccessibilityState = {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  profile: A11yProfileId;
  profileOverride: A11yProfileId | null;
  setProfileOverride: (v: A11yProfileId | null) => void;
  country: string;
  contrast: (typeof CONTRAST_VALUES)[number];
  setContrast: (v: (typeof CONTRAST_VALUES)[number]) => void;
  motion: "reduce" | "default";
  setMotion: (v: "reduce" | "default") => void;
  fontScale: (typeof FONT_SCALE_VALUES)[number];
  setFontScale: (v: (typeof FONT_SCALE_VALUES)[number]) => void;
  profileOptions: readonly A11yProfileId[];
};

const defaultValue: AccessibilityState = {
  enabled: false,
  setEnabled: () => {},
  profile: "WCAG21_AA_DEFAULT",
  profileOverride: null,
  setProfileOverride: () => {},
  country: defaultCountry,
  contrast: "high",
  setContrast: () => {},
  motion: "reduce",
  setMotion: () => {},
  fontScale: "default",
  setFontScale: () => {},
  profileOptions: A11Y_PROFILE_IDS,
};

const AccessibilityContext = React.createContext<AccessibilityState>(defaultValue);

export function useAccessibility() {
  const ctx = React.useContext(AccessibilityContext);
  return ctx ?? defaultValue;
}

type AccessibilityProviderProps = { children: React.ReactNode };

export function AccessibilityProvider({ children }: AccessibilityProviderProps) {
  const params = useParams();
  const country =
    (typeof params?.country === "string" ? params.country : null) ?? defaultCountry;
  const defaultProfile = getDefaultA11yProfile(country);

  const [stored, setStored] = React.useState<Stored>(readStored);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setStored(readStored());
    setHydrated(true);
  }, []);

  const enabled = stored.enabled ?? false;
  const profileOverride: A11yProfileId | null =
    stored.profile && isA11yProfileId(stored.profile) ? stored.profile : null;
  const profile: A11yProfileId = profileOverride ?? defaultProfile;
  const contrast = stored.contrast ?? "high";
  const motion = stored.motion ?? "reduce";
  const fontScale = stored.fontScale ?? "default";

  const setEnabled = React.useCallback((v: boolean) => {
    setStored((prev) => {
      const next = { ...prev, enabled: v };
      writeStored(next);
      return next;
    });
  }, []);

  const setProfileOverride = React.useCallback((v: A11yProfileId | null) => {
    setStored((prev) => {
      const next = { ...prev, profile: v ?? undefined };
      writeStored(next);
      return next;
    });
  }, []);

  const setContrast = React.useCallback((v: (typeof CONTRAST_VALUES)[number]) => {
    setStored((prev) => {
      const next = { ...prev, contrast: v };
      writeStored(next);
      return next;
    });
  }, []);

  const setMotion = React.useCallback((v: "reduce" | "default") => {
    setStored((prev) => {
      const next = { ...prev, motion: v };
      writeStored(next);
      return next;
    });
  }, []);

  const setFontScale = React.useCallback((v: (typeof FONT_SCALE_VALUES)[number]) => {
    setStored((prev) => {
      const next = { ...prev, fontScale: v };
      writeStored(next);
      return next;
    });
  }, []);

  // Apply data attributes to <html> when hydrated and enabled
  React.useEffect(() => {
    if (!hydrated || typeof document === "undefined") return;
    const el = document.documentElement;
    if (enabled) {
      el.setAttribute("data-a11y-profile", profile);
      el.setAttribute("data-a11y-contrast", contrast);
      el.setAttribute("data-a11y-motion", motion);
      el.setAttribute("data-a11y-fontscale", fontScale);
    } else {
      el.removeAttribute("data-a11y-profile");
      el.removeAttribute("data-a11y-contrast");
      el.removeAttribute("data-a11y-motion");
      el.removeAttribute("data-a11y-fontscale");
    }
    return () => {
      el.removeAttribute("data-a11y-profile");
      el.removeAttribute("data-a11y-contrast");
      el.removeAttribute("data-a11y-motion");
      el.removeAttribute("data-a11y-fontscale");
    };
  }, [hydrated, enabled, profile, contrast, motion, fontScale]);

  const value: AccessibilityState = React.useMemo(
    () => ({
      enabled,
      setEnabled,
      profile,
      profileOverride,
      setProfileOverride,
      country,
      contrast,
      setContrast,
      motion,
      setMotion,
      fontScale,
      setFontScale,
      profileOptions: A11Y_PROFILE_IDS,
    }),
    [
      enabled,
      setEnabled,
      profile,
      profileOverride,
      setProfileOverride,
      country,
      contrast,
      setContrast,
      motion,
      setMotion,
      fontScale,
      setFontScale,
    ],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}
