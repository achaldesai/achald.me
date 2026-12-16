import { cn } from "@/lib/utils";

export function LinkButton({
  variant = "primary",
  className,
  ...props
}: React.ComponentProps<"a"> & { variant?: "primary" | "outline" }) {
  return (
    <a
      className={cn(
        "inline-flex min-h-12 items-center rounded-[0.25rem] border-2 px-5 py-2 text-[1.125rem] leading-tight font-semibold transition-colors",
        variant === "primary"
          ? "border-primary bg-primary text-primary-foreground hover:border-foreground"
          : "border-input hover:border-foreground",
        className,
      )}
      {...props}
    />
  );
}
