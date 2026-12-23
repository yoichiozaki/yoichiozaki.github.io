import Link from "next/link";
import type { ReactNode } from "react";
import { type Locale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { books, projects, type Project } from "@/data/projects";

type Labels = Awaited<ReturnType<typeof getDictionary>>["portfolio"];

const linkClassName = "text-sm font-medium text-accent hover:underline";

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  return {
    title: dict.portfolio.title,
    description: dict.portfolio.description,
  };
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClassName}>
      {children} →
    </a>
  );
}

function ProjectCard({
  project,
  locale,
  labels,
}: {
  project: Project;
  locale: Locale;
  labels: Labels;
}) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-muted/30 p-6 space-y-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5">
      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <h3 className="text-lg font-medium transition-colors group-hover:text-accent">
        {project.title}
      </h3>
      <p className="leading-relaxed text-muted-foreground">
        {project.description[locale]}
      </p>
      <div className="flex flex-wrap gap-2">
        {project.tech.map((t) => (
          <span
            key={t}
            className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted-foreground"
          >
            {t}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {project.github && (
          <ExternalLink href={project.github}>{labels.viewSource}</ExternalLink>
        )}
        {project.demo && <ExternalLink href={project.demo}>{labels.viewDemo}</ExternalLink>}
        {project.docs && <ExternalLink href={project.docs}>{labels.viewDocs}</ExternalLink>}
        {project.article && (
          <Link href={`/${locale}/blog/${project.article}`} className={linkClassName}>
            {labels.readArticle} →
          </Link>
        )}
        {project.links?.map((link) => (
          <ExternalLink key={link.href} href={link.href}>
            {link.label[locale]}
          </ExternalLink>
        ))}
      </div>
    </div>
  );
}

export default async function PortfolioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  const sections = [
    { id: "books", title: dict.portfolio.books, items: books },
    { id: "projects", title: dict.portfolio.projects, items: projects },
  ];

  return (
    <div className="space-y-12">
      <header className="space-y-3">
        <h1 className="display-serif text-3xl sm:text-4xl">{dict.portfolio.title}</h1>
        <p className="text-muted-foreground">{dict.portfolio.description}</p>
      </header>

      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="space-y-5">
          <h2 id={section.id} className="flex items-center gap-3 text-xl font-medium">
            <span className="h-5 w-1 rounded-full bg-accent" />
            {section.title}
          </h2>
          <div className="space-y-5">
            {section.items.map((project) => (
              <ProjectCard
                key={project.title}
                project={project}
                locale={locale as Locale}
                labels={dict.portfolio}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
