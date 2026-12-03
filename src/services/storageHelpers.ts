import fs from 'fs';
import path from 'path';

export function atomicWriteJsonFile(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  try {
    const serialized = JSON.stringify(data, null, 2);
    if (serialized === undefined) {
      throw new Error('Cannot serialize undefined payload to JSON.');
    }
    fs.writeFileSync(tmpPath, serialized, 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
    throw err;
  }
}
