export interface StudioBridge {
  play: () => void
  replay: () => void
  resetMotion: () => void
  resetAll: () => void
  openExport: () => void
}

let bridge: StudioBridge | null = null

export function setStudioBridge(next: StudioBridge | null) {
  bridge = next
}

export function getStudioBridge() {
  return bridge
}
