// Material-style touch feedback for the editor and the dashboard: a ripple that spreads from the point pressed.
// The ripple is drawn in its own layer laid over the pressed control (never inside it), so the editor's
// own drawing is not disturbed.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const targets = [
    'button', 'a.btn', '.kura-dash', '[role="button"]', '[role="tab"]', '[role="option"]', '[role="menuitem"]',
    '[role="menuitemradio"]', '[role="menuitemcheckbox"]', '[role="treeitem"]', '[role="radio"]', '[role="row"]', '.days li a',
  ].join(',')
  const style = document.createElement('style')
  style.textContent = `
    .md-ripple-host { position: fixed; overflow: hidden; pointer-events: none; z-index: 2147483000; }
    .md-ripple { position: absolute; border-radius: 50%; opacity: .14; transform: scale(0);
      animation: md-ripple-in 450ms cubic-bezier(.2, 0, 0, 1) forwards; }
    .md-ripple.out { animation: md-ripple-in 450ms cubic-bezier(.2, 0, 0, 1) forwards, md-ripple-out 300ms linear forwards; }
    @keyframes md-ripple-in { to { transform: scale(1); } }
    @keyframes md-ripple-out { to { opacity: 0; } }
  `
  document.head.append(style)

  addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    const target = event.target.closest?.(targets)
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true') return
    const box = target.getBoundingClientRect()
    if (!box.width || !box.height) return
    const host = document.createElement('span')
    host.className = 'md-ripple-host'
    Object.assign(host.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: getComputedStyle(target).borderRadius })
    const size = Math.hypot(Math.max(event.clientX - box.left, box.right - event.clientX), Math.max(event.clientY - box.top, box.bottom - event.clientY)) * 2
    const ripple = document.createElement('span')
    ripple.className = 'md-ripple'
    Object.assign(ripple.style, {
      width: `${size}px`, height: `${size}px`, left: `${event.clientX - box.left - size / 2}px`, top: `${event.clientY - box.top - size / 2}px`,
      background: getComputedStyle(target).color,
    })
    host.append(ripple)
    document.body.append(host)
    const release = () => {
      ripple.classList.add('out')
      setTimeout(() => host.remove(), 500)
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
      removeEventListener('scroll', release, true)
    }
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
    addEventListener('scroll', release, true)
  }, { passive: true })
})()
