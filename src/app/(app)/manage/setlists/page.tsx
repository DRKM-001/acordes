import { redirect } from "next/navigation";

// "My set lists" now lives on the Set lists page as the "Todas" view.
export default function MySetlistsRedirect() {
  redirect("/setlists?scope=all");
}
