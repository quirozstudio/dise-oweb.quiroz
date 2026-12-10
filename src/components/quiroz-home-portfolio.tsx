import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, PanelsTopLeft } from 'lucide-react'
import type { Project } from './portfolio'
import './quiroz-home-portfolio.css'

const base = import.meta.env.BASE_URL

function ProjectCard({ project, clone = false }: { project: Project; clone?: boolean }) {
  const [failed, setFailed] = useState(false)

  if (!project.href) {
    return (
      <li className={'qhp-slide' + (clone ? ' qhp-slide--clone' : '')} aria-hidden={clone || undefined}>
        <article className="qhp-card qhp-card-description">
          {project.image && <img className="qhp-card-description-image" src={base + project.image.slice(1)} alt={project.alt} loading="lazy" decoding="async" />}
          <div className="qhp-card-description-copy">
            <small>{project.sector}</small>
            <h4>{project.name}</h4>
            <p>{project.statement}</p>
          </div>
        </article>
      </li>
    )
  }

  const external = /^https?:\/\//.test(project.href)
  const href = project.href.startsWith('/') ? base + project.href.slice(1) : project.href

  return (
    <li className={'qhp-slide' + (clone ? ' qhp-slide--clone' : '')} aria-hidden={clone || undefined}>
      <article className="qhp-card">
        <a className="qhp-card-main" href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined} tabIndex={clone ? -1 : undefined}>
          <span className="qhp-card-media">
            {failed || !project.image ? (
              <span className="qhp-card-placeholder" aria-hidden="true"><PanelsTopLeft /></span>
            ) : (
              <img src={base + project.image.slice(1)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
            )}
          </span>
          <span className="qhp-card-copy">
            <strong>{project.name}</strong>
            <small>{project.sector}</small>
            <span className="qhp-card-arrow" aria-hidden="true"><ArrowUpRight /></span>
          </span>
        </a>
        {project.statement && <p className="qhp-case-summary">{project.statement}</p>}
        {project.features && (
          <ul className="qhp-features" aria-label={'Funciones de ' + project.name}>
            {project.features.map(feature => <li key={feature}>{feature}</li>)}
          </ul>
        )}
        {project.actions && (
            <ul className="qhp-card-actions" aria-label={'Enlaces de ' + project.name}>
              {project.actions.map(action => (
                <li key={action.label}>
                  <a href={action.href} target="_blank" rel="noreferrer" tabIndex={clone ? -1 : undefined} aria-label={action.label + ' de ' + project.name}>
                    {action.label} <ArrowUpRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
        )}
      </article>
    </li>
  )
}

function PortfolioRow({ id, title, items }: { id: string; title: string; items: readonly Project[] }) {
  const track = useRef<HTMLUListElement>(null)
  const isHovered = useRef(false)
  const hasFocus = useRef(false)
  const pausedRef = useRef(false)
  const loopWidth = useRef(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const list = track.current
    if (!list) return

    function measureLoop() {
      const currentList = track.current
      if (!currentList) return
      const firstClone = currentList.children[items.length] as HTMLElement | undefined
      const first = currentList.children[0] as HTMLElement | undefined
      loopWidth.current = firstClone && first ? firstClone.offsetLeft - first.offsetLeft : 0
    }

    measureLoop()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measureLoop)
    observer?.observe(list)
    if (!observer) window.addEventListener('resize', measureLoop)
    return () => {
      observer?.disconnect()
      if (!observer) window.removeEventListener('resize', measureLoop)
    }
  }, [items.length])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const list = track.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!list || items.length < 2 || reduceMotion.matches) return

    let frame = 0
    let previousTime = performance.now()

    const animate = (time: number) => {
      const elapsed = Math.min(time - previousTime, 50)
      previousTime = time
      if (!pausedRef.current && !isHovered.current && !hasFocus.current && loopWidth.current > 0) {
        list.scrollLeft += elapsed * .018
        if (list.scrollLeft >= loopWidth.current) list.scrollLeft -= loopWidth.current
      }
      frame = window.requestAnimationFrame(animate)
    }

    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [items.length])

  function move(direction: -1 | 1) {
    const list = track.current
    if (!list || list.children.length < 2) return
    const first = list.children[0].getBoundingClientRect()
    const second = list.children[1].getBoundingClientRect()
    const step = second.left - first.left
    if (direction < 0 && list.scrollLeft <= 1 && loopWidth.current > 0) list.scrollLeft = loopWidth.current
    list.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  if (items.length === 0) return null

  return (
    <section className="qhp-row" aria-labelledby={id + '-title'}>
      <h3 id={id + '-title'}>{title}</h3>
      <ul
        className="qhp-track"
        id={id + '-track'}
        ref={track}
        aria-labelledby={id + '-title'}
        onPointerEnter={() => { isHovered.current = true }}
        onPointerLeave={() => { isHovered.current = false }}
        onFocusCapture={() => { hasFocus.current = true }}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hasFocus.current = false
        }}
      >
        {items.map(project => <ProjectCard key={project.id} project={project} />)}
        {items.map(project => <ProjectCard key={project.id + '-clone'} project={project} clone />)}
      </ul>
      <div className="qhp-controls" role="group" aria-label={'Navegar: ' + title}>
        <button className="qhp-arrow" type="button" onClick={() => move(-1)} aria-label="Proyectos anteriores" aria-controls={id + '-track'}><ArrowLeft aria-hidden="true" /></button>
        <button className="qhp-arrow" type="button" onClick={() => move(1)} aria-label="Más proyectos" aria-controls={id + '-track'}><ArrowRight aria-hidden="true" /></button>
        <button className="qhp-pause" type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused} aria-controls={id + '-track'}>
          {paused ? 'Reanudar carrusel' : 'Pausar carrusel'}
        </button>
      </div>
    </section>
  )
}

export function HomePortfolio({ items }: { items: readonly Project[] }) {
  return (
    <section className="qhp" id="portfolio" aria-labelledby="qhp-title">
      <div className="qhp-inner">
        <header className="qhp-heading">
          <p className="qhp-meta">Trabajo seleccionado</p>
          <h2 id="qhp-title">Webs, cartas QR y herramientas</h2>
          <a className="qhp-all" href={base + 'proyectos/'}>Ver todos los proyectos <ArrowUpRight aria-hidden="true" /></a>
        </header>
        <PortfolioRow id="qhp-clientes" title="Proyectos para negocios" items={items.filter(project => project.group === 'client')} />
        <PortfolioRow id="qhp-propios" title="Proyectos propios" items={items.filter(project => project.group === 'own')} />
      </div>
    </section>
  )
}
