import { Shield, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function RoleBadge({
  role,
  className,
}: {
  role: "admin" | "member";
  className?: string;
}) {
  const isAdmin = role === "admin";

  return (
    <Badge
      variant={isAdmin ? "default" : "secondary"}
      className={cn(
        "gap-1 capitalize",
        isAdmin &&
          "border-violet-200/70 bg-violet-50 text-violet-700 hover:bg-violet-50 dark:border-violet-800/50 dark:bg-violet-950/50 dark:text-violet-300",
        className,
      )}
    >
      {isAdmin ? (
        <Shield className="size-3" />
      ) : (
        <UserRound className="size-3" />
      )}
      {role}
    </Badge>
  );
}
