/**
 * Draws the posters HikeScene.astro shows until the scene is ready: the first
 * view of the trail, per time of day, upright and wide. Run it again after
 * changing how the start of the trail looks.
 *
 *   npm run dev
 *   npx -p playwright node scripts/hike-posters.mjs   (add a url if it is not localhost:4321)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2] ?? 'http://localhost:4321';
const out = fileURLToPath(new URL('../src/assets/hike/', import.meta.url));

/** in drawn pixels. Wider than most screens, the sides get cropped */
const SHAPES = { tall: [249, 250], wide: [640, 240] };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(
  ['night', 'dawn', 'day', 'dusk'].map(async (hour) => {
    const page = await browser.newPage();
    // a page without a scene of its own
    await page.goto(`${url}/work`);
    for (const [shape, [w, h]] of Object.entries(SHAPES)) {
      const png = await page.evaluate(
        async ({ hour, w, h }) => {
          const [{ createHike }, { PIXEL_ART }] = await Promise.all([import('/src/lib/hike-scene.ts'), import('/src/lib/hike-pixel.ts')]);
          const canvas = document.createElement('canvas');
          canvas.style.cssText = `position:fixed;inset:0 auto auto 0;width:${w}px;height:${h}px`;
          document.body.append(canvas);
          // keeps the drawing around, so it can be read
          canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, depth: true });
          const light = PIXEL_ART.lights[hour];
          const faded = 'float f = e.x * e.y;';
          if (!PIXEL_ART.post.includes(faded)) throw new Error('the edge fade in hike-pixel.ts has moved');
          const hike = await createHike(canvas, {
            mode: 'scroll',
            still: true,
            at: 0,
            style: {
              ...PIXEL_ART,
              pixel: () => 1,
              lights: { night: light, dawn: light, day: light, dusk: light },
              post: PIXEL_ART.post.replace(faded, 'float f = 1.;'), // css fades the poster
            },
          });
          const data = canvas.toDataURL('image/png');
          hike.dispose();
          canvas.remove();
          return data;
        },
        { hour, w, h },
      );
      const file = `${hour}-${shape}.webp`;
      const { size } = await sharp(Buffer.from(png.split(',')[1], 'base64')).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(out + file);
      console.log(file, `${Math.round(size / 1024)}KB`);
    }
  }),
);
await browser.close();
