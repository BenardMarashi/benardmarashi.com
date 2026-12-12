// Shared state between the scroll choreography (main.js) and the 3D scene (scene.js).
// GSAP tweens these values; the scene eases toward them every frame.
export const stage = {
  x: 0,        // horizontal offset as a fraction of half the viewport width (-1..1)
  y: 0,        // vertical offset in world units
  rotY: 0,     // head yaw in radians
  rotX: 0,     // head pitch in radians
  scale: 1,
  lift: 0,     // extra upward shift as a fraction of the viewport height (phones)
  pointer: { x: 0, y: 0, active: false },
};
