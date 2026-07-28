const fs = require('fs');

const date = new Date().toISOString().split('T')[0];
const entry = `## ${date} - High-frequency DOM Mutation vs React State
**Learning:** React state (\`useState\`) updates are too heavy for high-frequency events like \`mousemove\` (60-120Hz). Relying on them for positioning elements like a custom cursor creates severe main thread contention and triggers unnecessary, expensive component re-renders.
**Action:** Always prefer direct DOM manipulation via \`useRef\` (e.g. \`ref.current.style.left = ...\`) over React state when handling continuous input streams like mouse tracking, scrolling, or drag-and-drop proxies.
`;

const mdFile = '.jules/bolt.md';

if (fs.existsSync(mdFile)) {
    fs.appendFileSync(mdFile, '\n' + entry);
} else {
    fs.mkdirSync('.jules', { recursive: true });
    fs.writeFileSync(mdFile, entry);
}
