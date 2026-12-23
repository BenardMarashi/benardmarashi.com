// Shared state between the scroll choreography (main.js) and the 3D scene (scene.js).
// GSAP tweens these values; the scene eases toward them every frame.
export const stage = {
  p: 0,         // prologue progress, 0 (whole temple) .. 1 (the bust, the name)
  x: 0,         // bust horizontal offset as a fraction of half the viewport width (-1..1)
  y: 0,         // bust vertical offset in world units
  introX: 0,    // extra offsets while the prologue's statements are on screen
  introY: 0,
  rotY: 0,      // bust yaw in radians
  rotX: 0,      // bust pitch in radians
  scale: 1,
  room: 'hero', // the room on screen
  show: 'pair', // the exhibit on screen: 'pair' (king and queen), 'board' or 'bust'
  want: { board: false, bust: false }, // load the next room's model ahead of time
  staticIntro: false, // reduced motion / no temple: the prologue is a still
  bustOn: 0,    // bust visibility when the prologue is a still
  spinHover: false, // pointer is over the bust where it can be turned
  pointer: { x: 0, y: 0, active: false },
};
