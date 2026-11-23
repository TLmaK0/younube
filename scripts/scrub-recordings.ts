// Gives every recording the fake IP (issue #51). Run by scripts/record.sh after a capture.
import { scrubRecordings } from '../server/src/upstream/scrubRecordings.js';

const dir = process.argv[2] ?? 'server/fixtures/upstream';
console.log(`scrubbed ${scrubRecordings(dir)} recordings in ${dir}`);
