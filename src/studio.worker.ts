import { studio } from './studio'
type Scene = Awaited<ReturnType<typeof studio>>
let scene: Scene

// A resposta só libera outro quadro depois de a GPU concluir este.
// O thread da interface continua livre para registrar o gesto mais recente.
async function waitForGPU() {
  const gl = scene.renderer.getContext() as WebGL2RenderingContext
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  gl.flush()
  while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  gl.deleteSync(fence)
}
self.onmessage = async ({ data }) => {
  try {
    if (data.canvas) {
      data.canvas.addEventListener('webglcontextlost', () => self.postMessage('lost'))
      scene = await studio(data.canvas, data.bytes)
      self.postMessage('initialized')
    } else {
      if (data.size) scene.resize(...(data.size as [number, number, number]))
      scene.draw(...(data.pose as [number,number,number,number]))
      await waitForGPU()
      self.postMessage('drawn')
    }
  } catch (error) {
    console.error(error)
    self.postMessage('lost')
  }
}
