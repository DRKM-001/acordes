"use client";

import { useTransition } from "react";
import {
  MoreHorizontal,
  Shield,
  ShieldCheck,
  User,
  UserMinus,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n/client";
import type { OrgRole } from "@/lib/types";

/** Per-member ⋯ menu: change role, remove. */
export function MemberMenu({
  name,
  role,
  canChangeRole,
  canMakeOwner,
  canRemove,
  labels,
  setRole,
  remove,
}: {
  name: string;
  role: OrgRole;
  canChangeRole: boolean;
  canMakeOwner: boolean;
  canRemove: boolean;
  labels: Record<OrgRole, string>;
  setRole: (role: OrgRole) => Promise<void>;
  remove: () => Promise<void>;
}) {
  const t = useT();
  const [pending, start] = useTransition();
  // Keep the column even when there is nothing to do, so rows line up.
  if (!canChangeRole && !canRemove)
    return <span className="size-8 shrink-0" aria-hidden />;
  const roles: { r: OrgRole; icon: typeof User; show: boolean }[] = [
    { r: "owner", icon: ShieldCheck, show: canMakeOwner },
    { r: "admin", icon: Shield, show: true },
    { r: "member", icon: User, show: true },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label="More"
          />
        }
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <MoreHorizontal className="size-4" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {canChangeRole && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-mono text-[10px] tracking-wider uppercase">
              {t("orgPage.roleLabel")}
            </DropdownMenuLabel>
            {roles
              .filter((x) => x.show)
              .map(({ r, icon: Icon }) => (
                <DropdownMenuItem
                  key={r}
                  disabled={r === role}
                  onClick={() => start(() => setRole(r))}
                >
                  <Icon className="size-4" /> {labels[r]}
                  {r === role && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      ✓
                    </span>
                  )}
                </DropdownMenuItem>
              ))}
          </DropdownMenuGroup>
        )}
        {canChangeRole && canRemove && <DropdownMenuSeparator />}
        {canRemove && (
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                if (window.confirm(`${t("orgPage.remove")} ${name}?`))
                  start(() => remove());
              }}
            >
              <UserMinus className="size-4" /> {t("orgPage.remove")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
