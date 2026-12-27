// Lists free photos for a topic. Run: npm run photos -- "Wombat"   or: npm run photos -- "Category:Vombatus ursinus"
import { photosIn } from './commons.mjs';

const title = process.argv.slice(2).join(' ').trim();
if (!title) { console.error('Name a Wikipedia article or a Commons category. Example: npm run photos -- "Wombat"'); process.exit(1); }
try {
  const found = await photosIn(title);
  if (!found.length) console.log(`No free photos in "${title}". Try a nearby article, or a "Category:..." name from commons.wikimedia.org.`);
  for (const one of found) console.log(`${one.file}\n  ${one.width}x${one.height}, ${one.license}\n  ${one.about.slice(0, 160) || 'No description'}\n  Look at it: ${one.thumb}\n`);
} catch (error) { console.error(`Could not read "${title}": ${error.message}`); process.exit(1); }
