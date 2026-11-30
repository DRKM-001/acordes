import Link from "next/link";
import { Building2, ChevronRight } from "lucide-react";

/** Tappable chip naming the current org; opens its page. */
export function OrgChip({
  org,
}: {
  org: { slug: string; name: string; avatar_url?: string | null };
}) {
  return (
    <Link
      href={`/org/${org.slug}`}
      className="group mt-1 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      {org.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={org.avatar_url}
          alt=""
          className="size-3.5 rounded-sm object-cover"
        />
      ) : (
        <Building2 className="size-3.5" />
      )}
      <span className="font-medium">{org.name}</span>
      <ChevronRight className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
