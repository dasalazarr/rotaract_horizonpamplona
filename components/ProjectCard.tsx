import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Target, Users } from 'lucide-react';
import { Project } from '@/content/projects';
import { Badge } from '@/components/ui/badge';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  // Las campañas con landing propia (p. ej. /navidad) enlazan directamente a ella.
  const href = project.landing ?? `/proyectos/${project.slug}`;
  return (
    <article
      id={`project-card-${project.slug}`}
      className="liquid-glass rounded-2xl overflow-hidden group flex flex-col h-full transition-transform duration-300 hover:-translate-y-1"
    >
      {/* 16:10 Cover image */}
      <Link
        href={href}
        className="relative aspect-[16/10] w-full overflow-hidden bg-paper-soft block focus:outline-none"
        tabIndex={-1}
      >
        <Image
          src={project.cover}
          alt={project.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-60" />

        {/* Status Pill */}
        <div className="absolute top-4 left-4 flex gap-2 items-center">
          <Badge
            variant={project.status === 'activo' ? 'default' : 'glass'}
            className="text-xs capitalize font-medium"
          >
            {project.statusLabel}
          </Badge>
          {project.ods[0] && (
            <Badge variant="muted" className="text-xs">
              ODS {project.ods[0].number}
            </Badge>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between">
        <div>
          <span className="text-xs uppercase tracking-wider text-accent-deep font-medium block mb-2">
            {project.area}
          </span>

          <Link href={href} className="block group-hover:text-accent transition-colors">
            <h3 className="font-display text-2xl font-normal text-ink mb-2.5 leading-snug">
              {project.name}
            </h3>
          </Link>

          <p className="text-sm text-muted line-clamp-2 leading-relaxed mb-4">
            {project.excerpt}
          </p>

          {/* Meta row: Presupuesto · mockup and impact (o la fecha, en campañas) */}
          <div className="py-3 px-4 rounded-xl bg-ink/5 border border-line flex items-center justify-between text-xs text-muted mb-4">
            {project.highlight ? (
              <span className="text-accent-deep font-semibold">{project.highlight}</span>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-ink font-medium">Presupuesto:</span>
                <span className="text-accent-deep font-semibold">{project.indicators.budget}</span>
                <span className="text-muted/70">(mockup)</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-muted" />
              <span>{project.indicators.peopleImpacted}</span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-line flex items-center justify-between">
          <Link
            href={href}
            className="inline-flex items-center text-sm font-medium text-accent-deep group-hover:opacity-70 transition-opacity"
          >
            {project.landing ? project.cta.primaryText : 'Ver proyecto'}
            <ArrowRight className="w-4 h-4 ml-1.5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <span className="text-xs text-muted">{project.landing ? 'Voluntariado abierto' : `${project.indicators.volunteers} voluntarios`}</span>
        </div>
      </div>
    </article>
  );
}
