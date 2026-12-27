// Navigating away while WebKit is still connecting must not send a stale
// presence/seat request, or trigger a reconnect from the previous screen.
export function closeChannel(socket?: WebSocket) {
  if (!socket) return
  socket.onmessage = socket.onclose = null
  if (socket.readyState === WebSocket.CONNECTING) {
    socket.onopen = () => socket.close()
  } else if (socket.readyState === WebSocket.OPEN) {
    socket.close()
  }
}
