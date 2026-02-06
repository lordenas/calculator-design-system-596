import { redirect } from "next/navigation";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

export default function NotFound() {
  redirect(`/${defaultLanguage}/${defaultCountry}`);
}
