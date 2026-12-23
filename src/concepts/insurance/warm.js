// Draws one hidden frame and waits for the graphics card to finish it, so shaders are ready before the entrance begins.
export async function warm({ renderer, scene, camera }) {
  const gl = renderer.getContext(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const end = performance.now() + 8000;
  while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < end) await new Promise((r) => setTimeout(r, 30));
  gl.deleteSync(f);
}
