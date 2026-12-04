import { Check, Link2, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Copies the current URL, which encodes the whole scenario (see lib/scenarioUrl.ts). */
export function CopyLinkButton() {
  // The outcome shows on the icon for a moment (and is announced), not in a toast.
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    const url = window.location.href
    const ok = await copyText(url)
    setStatus(ok ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('idle'), ok ? 1500 : 4000)
  }
  const message =
    status === 'copied'
      ? 'Link copied'
      : status === 'failed'
        ? 'Couldn’t copy. Use the address bar instead'
        : 'Copy link to this scenario'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy link to this scenario"
          onClick={copy}
        >
          {status === 'copied' ? (
            <Check className="text-primary" />
          ) : status === 'failed' ? (
            <TriangleAlert className="text-destructive" />
          ) : (
            <Link2 />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{message}</TooltipContent>
      <span role="status" aria-live="polite" className="sr-only">
        {status === 'idle' ? '' : message}
      </span>
    </Tooltip>
  )
}

/**
 * navigator.clipboard only exists on secure origins (https, localhost). On a plain-http
 * host such as a dev box, fall back to a hidden textarea + execCommand('copy').
 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (window.isSecureContext && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Permission denied etc.: try the fallback.
  }
  const el = document.createElement('textarea')
  el.value = text
  el.setAttribute('readonly', '')
  el.style.position = 'fixed'
  el.style.opacity = '0'
  document.body.append(el)
  el.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    el.remove()
  }
}
