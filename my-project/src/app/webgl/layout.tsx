import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { WEBGL_RESOURCES } from "@/components/webgl/resources";

/* Wraps every /webgl page (the steps and /webgl/effects) with a resources
 * footer. Normal flow after the page, so it scrolls with Lenis and stays
 * clear of the fixed controls. No <section>: globals.css styles every
 * section as a full-height grid. */
export default function WebglLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <footer className="relative mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 pb-20">
        <h2 className="text-muted-foreground text-caption">Resources</h2>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {WEBGL_RESOURCES.map((r) => (
            <li key={r.href} className="flex flex-col gap-1">
              <a
                href={r.href}
                target="_blank"
                rel="noreferrer"
                className="group/link flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
              >
                {r.label}
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  size={14}
                  strokeWidth={1.75}
                  className="text-muted-foreground transition-transform duration-150 ease-out group-hover/link:translate-x-px group-hover/link:-translate-y-px"
                />
              </a>
              <span className="text-muted-foreground text-caption text-pretty">
                {r.note}
              </span>
            </li>
          ))}
        </ul>
      </footer>
    </>
  );
}
