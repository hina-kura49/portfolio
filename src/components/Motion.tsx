import { useEffect, useRef } from 'react'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Split text into spans so each character can animate in with a stagger.
 *  With `gradient`, the characters share one gradient (each shows its own slice). */
export function SplitText({ text, start = 0, gradient = false }: { text: string; start?: number; gradient?: boolean }) {
  // Latin words are kept together so a narrow screen breaks the line between words, not inside one.
  // Katakana words stay together too; other Japanese letters may break on their own.
  // A zero-width space (U+200B) marks where a long word may break. 、 and 。 never start a line.
  const tokens = text.match(/[A-Za-z0-9.,'’-]+|[\u30A0-\u30FF]+[、。]?|\u200b|\s+|[^A-Za-z0-9.,'’\s\u30A0-\u30FF\u200b、。-][、。]?|[、。]/g) ?? []
  const total = [...text].length
  let k = 0
  const letter = (ch: string) => {
    const i = k++
    return <span key={i} className={`char${gradient ? ' char-gradient' : ''}`} style={{ '--i': start + i, '--k': i, '--n': total } as React.CSSProperties}>
      {/\s/.test(ch) ? '\u00a0' : ch}
    </span>
  }
  return <>{tokens.map((token, t) => {
    const chars = [...token]
    if (token === '\u200b') { k++; return <wbr key={`b${t}`} /> }
    if (/^\s+$/.test(token)) return <span key={`s${t}`}>{chars.map(() => { k++; return ' ' }).join('')}</span>
    if (chars.length > 1) return <span key={`w${t}`} className="word">{chars.map(letter)}</span>
    return letter(token)
  })}</>
}

/** Thin bar at the top of the page that fills as you scroll. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - innerHeight
      bar.current?.style.setProperty('--progress', String(max > 0 ? scrollY / max : 0))
    }
    const onScroll = () => { frame ||= requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(frame) }
  }, [])
  return <div ref={bar} className="scroll-progress" aria-hidden="true" />
}

/** A ring that trails the mouse and grows over links and buttons (fine pointers only). */
export function CursorRing() {
  const ring = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced() || !matchMedia('(pointer: fine)').matches) return
    const el = ring.current!
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, frame = 0
    const loop = () => {
      x += (tx - x) * 0.18
      y += (ty - y) * 0.18
      el.style.transform = `translate(${x}px, ${y}px)`
      frame = requestAnimationFrame(loop)
    }
    const move = (event: PointerEvent) => {
      tx = event.clientX; ty = event.clientY
      el.classList.add('is-active')
      el.classList.toggle('is-hover', !!(event.target as Element).closest('a, button'))
    }
    const leave = () => el.classList.remove('is-active')
    addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    frame = requestAnimationFrame(loop)
    return () => { removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); cancelAnimationFrame(frame) }
  }, [])
  return <div ref={ring} className="cursor-ring" aria-hidden="true" />
}

/** Slowly flowing wave lines drawn on a canvas behind the hero. */
export function WaveLines() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')
    if (!ctx) return
    let frame = 0, visible = true
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2)
      el.width = el.clientWidth * ratio
      el.height = el.clientHeight * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    const draw = (time: number) => {
      const w = el.clientWidth, h = el.clientHeight, t = time / 1000
      ctx.clearRect(0, 0, w, h)
      const lines = 52
      // On narrow screens the hero is short, so keep the waves low and under the title.
      const narrow = w < 700
      const base = narrow ? 0.6 : 0.42, spread = narrow ? 0.3 : 0.42, swing = narrow ? 0.1 : 0.15
      for (let i = 0; i < lines; i++) {
        const p = i / (lines - 1)
        ctx.beginPath()
        for (let x = 0; x <= w; x += 12) {
          const u = x / w
          const y = h * (base + spread * p)
            + Math.sin(u * 3.2 + t * 0.5 + p * 2.2) * h * swing * (1 - u * 0.3)
            + Math.sin(u * 7 - t * 0.3 + p * 4) * h * 0.035
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        const gradient = ctx.createLinearGradient(0, 0, w, 0)
        // Fades in from the left edge, strongest toward the right.
        gradient.addColorStop(0, 'rgba(26, 115, 232, 0)')
        gradient.addColorStop(0.3, `rgba(26, 115, 232, ${0.1 + 0.18 * (1 - p)})`)
        gradient.addColorStop(0.7, `rgba(52, 168, 83, ${0.14 + 0.3 * (1 - p)})`)
        gradient.addColorStop(1, `rgba(26, 115, 232, ${0.12 + 0.28 * (1 - p)})`)
        ctx.strokeStyle = gradient
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
      if (visible && !reduced()) frame = requestAnimationFrame(draw)
    }
    resize()
    draw(0)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible && !reduced()) frame = requestAnimationFrame(draw)
    })
    observer.observe(el)
    addEventListener('resize', resize)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={canvas} className="wave-lines" aria-hidden="true" />
}
