import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const exposureLimit = 256 * 1024;
export const views = ['cover', 'flight', 'map', 'finder'] as const;
export type View = (typeof views)[number];

type PixelSize = {
  width: number;
  height: number;
};

export type Exposure = PixelSize & {
  view: View;
  name: string;
  query: string;
  size: number;
  sha256: string;
};

// The submitted photographs are browser JPEGs. Read the size from the
// image frame, skipping metadata (including any thumbnail) by segment length.
export function jpegFrame(image: Buffer): PixelSize {
  if (image.length < 4 || image.readUInt16BE(0) !== 0xffd8) {
    throw new Error('Missing JPEG start marker');
  }
  if (image.readUInt16BE(image.length - 2) !== 0xffd9) {
    throw new Error('Truncated JPEG');
  }

  let cursor = 2;
  let frame: PixelSize | undefined;
  while (cursor < image.length - 2) {
    if (image[cursor] !== 0xff) throw new Error('Malformed JPEG marker');
    while (image[cursor] === 0xff) cursor++;
    if (cursor + 3 > image.length - 2) throw new Error('Incomplete JPEG header');
    const marker = image[cursor++];
    const length = image.readUInt16BE(cursor);
    const end = cursor + length;
    if (length < 2 || end > image.length - 2) throw new Error('Invalid JPEG segment length');

    if (marker === 0xda) {
      if (!frame || length < 8 || end >= image.length - 2) {
        throw new Error('Missing JPEG frame or scan data');
      }
      return frame;
    }
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (frame || length < 11) throw new Error('Invalid JPEG frame header');
      const height = image.readUInt16BE(cursor + 3);
      const width = image.readUInt16BE(cursor + 5);
      const channels = image[cursor + 7];
      if (!width || !height || !channels || length !== 8 + 3 * channels) {
        throw new Error('Inconsistent JPEG frame dimensions or components');
      }
      frame = { width, height };
    }
    cursor = end;
  }
  throw new Error('JPEG has no image scan');
}

export function capturePlan(input: unknown) {
  if (!Array.isArray(input) || input.length !== views.length) {
    throw new Error('shots.json must describe the four Whalepost views');
  }
  return views.map((view, index) => {
    const shot = input[index];
    const name = (index + 1) + '-' + view + '.jpg';
    if (shot?.name !== name) throw new Error('Expected ' + name + ' in cover-first order');
    const query = shot.query;
    if (typeof query !== 'string' || !query.startsWith('?')) {
      throw new Error(name + ' needs a local preview query');
    }
    const params = new URLSearchParams(query);
    const language = params.get('lang');
    if (params.size !== 2 || params.get('shot') !== view || !['en', 'zh'].includes(language ?? '')) {
      throw new Error('Check the preview scene and language for ' + name);
    }
    return { view, name, query };
  });
}

export function surveyCaptures(root: string): Exposure[] {
  const folder = join(root, 'screenshots');
  if (!lstatSync(folder).isDirectory()) throw new Error('Expected a local screenshots directory');
  const plan = capturePlan(JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')));
  const actual = new Set(readdirSync(folder));
  const fingerprints = new Set<string>();
  const captures = plan.map(shot => {
    if (!actual.delete(shot.name)) throw new Error('Capture missing: ' + shot.name);
    const filename = join(folder, shot.name);
    const stat = lstatSync(filename);
    if (!stat.isFile() || stat.size > exposureLimit) {
      throw new Error(shot.name + ' must be a regular file within 256 KiB');
    }
    const bytes = readFileSync(filename);
    const digest = createHash('sha256').update(bytes).digest('hex');
    if (fingerprints.has(digest)) throw new Error('Repeated photograph: ' + shot.name);
    fingerprints.add(digest);
    const size = jpegFrame(bytes);
    if (Math.max(size.width, size.height) > 1280 || Math.min(size.width, size.height) < 480) {
      throw new Error(shot.name + ' has unsupported dimensions ' + size.width + 'x' + size.height);
    }
    return { ...shot, ...size, size: bytes.length, sha256: digest };
  });
  if (actual.size) throw new Error('Unexpected files in screenshots: ' + [...actual].join(', '));
  return captures;
}
