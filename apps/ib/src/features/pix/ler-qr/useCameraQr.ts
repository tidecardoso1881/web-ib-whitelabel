import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraEstado = 'desligada' | 'abrindo' | 'lendo' | 'sem-permissao' | 'sem-camera'

/** O navegador oferece câmera? (Precisa de HTTPS ou localhost.) */
export const temCamera = () =>
  typeof navigator !== 'undefined' &&
  typeof navigator.mediaDevices?.getUserMedia === 'function' &&
  (typeof window === 'undefined' || window.isSecureContext !== false)

const INTERVALO_MS = 250
const LADO_MAX = 960

/**
 * Câmera para ler QR Code (H6.10-c). Tudo fica no navegador: os quadros do vídeo são lidos
 * num canvas e nada é gravado nem enviado. A câmera desliga ao ler, ao fechar e ao sair da tela.
 * `onLer` recebe o texto do QR e devolve true se aceitou (aí a câmera desliga).
 */
export function useCameraQr(onLer: (texto: string) => boolean) {
  const [estado, setEstado] = useState<CameraEstado>('desligada')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  /** Muda a cada parar(): um getUserMedia que volta depois disso é descartado. */
  const vezRef = useRef(0)
  const canvasRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null>(
    null,
  )
  const onLerRef = useRef(onLer)
  useEffect(() => {
    onLerRef.current = onLer
  }, [onLer])

  const parar = useCallback((proximo: CameraEstado = 'desligada') => {
    vezRef.current += 1
    if (timerRef.current !== null) window.clearInterval(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setEstado(proximo)
  }, [])

  const ler = useCallback(() => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || !video.videoWidth) return
    const escala = Math.min(1, LADO_MAX / Math.max(video.videoWidth, video.videoHeight))
    const w = Math.round(video.videoWidth * escala)
    const h = Math.round(video.videoHeight * escala)
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      canvasRef.current = { canvas, ctx }
    }
    const { canvas, ctx } = canvasRef.current
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    ctx.drawImage(video, 0, 0, w, h)
    const texto = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data
    if (texto && onLerRef.current(texto)) parar()
  }, [parar])

  const abrir = useCallback(async () => {
    if (!temCamera()) {
      setEstado('sem-camera')
      return
    }
    const minhaVez = ++vezRef.current
    setEstado('abrindo')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      // Fechou a câmera ou saiu da tela enquanto o navegador pedia permissão.
      if (minhaVez !== vezRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      const video = videoRef.current
      if (video) {
        video.srcObject = stream
        await video.play().catch(() => undefined)
      }
      if (minhaVez !== vezRef.current) return
      setEstado('lendo')
      timerRef.current = window.setInterval(ler, INTERVALO_MS)
    } catch (e) {
      if (minhaVez !== vezRef.current) return
      const nome = e instanceof DOMException ? e.name : ''
      parar(nome === 'NotAllowedError' || nome === 'SecurityError' ? 'sem-permissao' : 'sem-camera')
    }
  }, [ler, parar])

  useEffect(() => () => parar(), [parar])

  return { estado, abrir, fechar: () => parar(), videoRef }
}
