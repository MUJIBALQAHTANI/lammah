// Two-party, explicit opt-in. Never record. Tear down both directions on a phase boundary.
export class Whisper {
  stream?: MediaStream
  pc?: RTCPeerConnection
  a = new Audio()
  signal: (x: any) => void
  disconnected = false
  constructor(send: (x: any) => void) {
    this.signal = send
  }
  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true },
      video: false,
    })
    if (this.disconnected) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    this.stream = stream
    this.signal({ type: 'ready' })
  }
  async rx(x: any, first: boolean) {
    if (!this.stream || this.disconnected) return
    if (x.type === 'ready') {
      if (!first) {
        this.signal({ type: 'ready' })
        return
      }
      this.pc?.close()
    }
    if (x.type === 'answer') {
      await this.pc?.setRemoteDescription(x)
      return
    }
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] })
    this.pc = pc
    this.stream.getAudioTracks().forEach((t) => pc.addTrack(t, this.stream!))
    pc.ontrack = (e) => {
      this.a.srcObject = e.streams[0]
      void this.a.play().catch(() => {})
    }
    if (x.type === 'offer') await pc.setRemoteDescription(x)
    await pc.setLocalDescription(x.type === 'offer' ? await pc.createAnswer() : await pc.createOffer())
    if (pc.iceGatheringState !== 'complete')
      await new Promise<void>((done) => {
        const timer = setTimeout(done, 2500)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer)
            done()
          }
        }
      })
    if (this.pc === pc && !this.disconnected) this.signal(pc.localDescription)
  }
  close() {
    this.disconnected = true
    this.stream?.getTracks().forEach((t) => t.stop())
    this.pc?.close()
    this.a.srcObject = null
  }
}
