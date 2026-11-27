import { Skia, type SkPathBuilder } from 'react-native-skia';

// Solid 24-unit SVG Repo logo supplied by the user; each source path keeps its own origin.
const xboxPaths = [
  'm24 12c0-.001 0-.001 0-.002 0-3.618-1.606-6.861-4.144-9.054l-.015-.013c-1.91 1.023-3.548 2.261-4.967 3.713l-.004.004c.044.046.087.085.131.132 3.719 4.012 7.106 9.73 6.546 12.471 1.53-1.985 2.452-4.508 2.452-7.246 0-.002 0-.004 0-.006z',
  'm12.591 3.955c1.68-1.104 3.699-1.833 5.872-2.022l.048-.003c-1.837-1.21-4.09-1.929-6.511-1.929-2.171 0-4.207.579-5.962 1.591l.058-.031c.658.567 2.837.781 5.484 2.4.143.089.316.142.502.142.189 0 .365-.055.513-.149l-.004.002z',
  'm9.166 6.778c.046-.049.093-.09.138-.138-1.17-1.134-2.446-2.174-3.806-3.1l-.099-.064c-.302-.221-.681-.354-1.091-.354-.146 0-.288.017-.425.049l.013-.002c-2.398 2.198-3.896 5.344-3.896 8.84 0 2.909 1.037 5.576 2.762 7.651l-.016-.02c-1.031-2.547 2.477-8.672 6.419-12.862z',
  'm12.084 9.198c-3.962 3.503-9.477 8.73-8.632 11.218 2.174 2.213 5.198 3.584 8.542 3.584 3.493 0 6.637-1.496 8.826-3.883l.008-.009c.486-2.618-4.755-7.337-8.744-10.91z',
];

// The three Bloom reveal contours in their original coordinate space.
const bloomPaths = [
  'M629 264L641 265L667 295L669 304L623 361L477 392L422 409L353 589L361 592L529 570L558 596L558 602L500 656L269 686L252 655L250 641L306 454L320 422L386 337Z',
  'M719 360L728 360L737 368L754 390L755 400L672 641L628 688L378 774L367 772L350 752L349 743L378 689L506 668L570 618L639 424L623 388Z',
  'M590 384L606 390L623 424L573 556L413 576L400 575L385 560L406 495L439 418Z',
];

const logos = {
  xbox: { paths: xboxPaths, centerX: 12, centerY: 12, radius: 12, entryY: 16.2, coreRadius: 2.16 },
  bloom: {
    paths: bloomPaths,
    centerX: 502,
    centerY: 519,
    radius: 255,
    entryY: 482,
    coreRadius: 70,
  },
};

export type RevealLogo = keyof typeof logos;

/** Build the selected mask only when the intro mounts. */
export function createLogoArtwork(width: number, height: number, logo: RevealLogo) {
  const shape = logos[logo];
  const radius = Math.min(width, height) * 0.16;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = radius / shape.radius;
  const builder = Skia.PathBuilder.Make();
  for (const segment of shape.paths) {
    const source = Skia.Path.MakeFromSVGString(segment);
    if (!source) throw new Error(`Invalid ${logo} logo path.`);
    builder.addPath(
      source,
      Skia.Matrix()
        .translate(-shape.centerX * scale, -shape.centerY * scale)
        .scale(scale),
    );
    source.dispose();
  }
  const solid = builder.build();
  builder.dispose();
  return {
    solid,
    centerX,
    centerY,
    zoom: {
      // The final viewport fits inside the Xbox lower lobe or the Bloom center gem.
      completionScale: ((Math.hypot(centerX, centerY) + 2) / (shape.coreRadius * scale)) * 1.08,
      entryY: (shape.entryY - shape.centerY) * scale,
    },
  };
}

function smooth(value: number) {
  'worklet';
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Flat Series X-style fade and hold, followed by a push through the actual SVG mask. */
export function getXboxFrame(
  progress: number,
  { completionScale, entryY }: ReturnType<typeof createLogoArtwork>['zoom'],
) {
  'worklet';
  const arrival = smooth((progress - 0.12) / 0.33);
  const push = Math.max(0, Math.min(1, (progress - 0.74) / 0.26)) ** 3;
  const scale = (0.86 + arrival * 0.14) * (1 + (completionScale - 1) * push);
  return {
    cover: smooth(progress / 0.12),
    scale,
    solid: arrival,
    entryY: entryY * push,
    masked: progress >= 0.74,
  };
}

/** Cut through the monochrome stage with the selected logo silhouette. */
export function appendXboxEntrance(
  builder: SkPathBuilder,
  artwork: ReturnType<typeof createLogoArtwork>,
  progress: number,
) {
  'worklet';
  const frame = getXboxFrame(progress, artwork.zoom);
  // Turn the visible logo into the opening without growing a second logo inside it.
  if (!frame.masked) return;
  builder.addPath(
    artwork.solid,
    Skia.Matrix()
      .translate(artwork.centerX, artwork.centerY)
      .scale(frame.scale)
      .translate(0, -frame.entryY),
  );
}
