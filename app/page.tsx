import { redirect } from "next/navigation";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

export default function Page() {
  redirect(`/${defaultLanguage}/${defaultCountry}`);
}
