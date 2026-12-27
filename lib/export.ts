import type { TemplateProps } from '@/components/templates/shared';

/** README.md for the user's GitHub profile repository (login/login). */
export function toMarkdown({ form, profile, ai, s }: TemplateProps): string {
  const url = (name: string) => profile?.repos.find((r) => r.name === name)?.url;
  const link = form.link && (/^https?:\/\//.test(form.link) ? form.link : `https://${form.link.replace(/^@/, 't.me/')}`);
  return [
    `# ${form.fullName}`,
    form.title && `**${form.title}**${form.location ? `, ${form.location}` : ''}`,
    ai.summary,
    ai.skills.length > 0 && `## ${s.skills}\n\n${ai.skills.map((k) => `\`${k}\``).join(' ')}`,
    ai.projects.length > 0 && `## ${s.projects}\n\n${ai.projects.map((p) => `- ${url(p.name) ? `[**${p.name}**](${url(p.name)})` : `**${p.name}**`}: ${p.description}`).join('\n')}`,
    (form.email || link) && `## ${s.contacts}\n\n${[form.email && `- ${form.email}`, link && `- ${link}`].filter(Boolean).join('\n')}`,
  ].filter(Boolean).join('\n\n') + '\n';
}

const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Word ignores flex layout: contacts become one line, right-aligned dates get spacing
const forWord = (html: string) => html
  .replace(/<ul class="t-contacts">([\s\S]*?)<\/ul>/, (_, li: string) => `<p>${li.replace(/<\/li>\s*<li>/g, ' | ').replace(/<\/?li>/g, '')}</p>`)
  .replace(/(<\/(?:strong|span)>)<span>(?=[^<])/g, '$1<span>&nbsp;&nbsp;&nbsp;');

// shortcut: HTML that Word and LibreOffice open as a document, not real .docx; use a docx library if an ATS rejects it
export const toWordHtml = (body: string, title: string) => `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escape(title)}</title><style>
@page { size: A4; margin: 18mm; }
body { font: 11pt "Times New Roman", serif; }
h1 { font-size: 20pt; margin: 0; } h2 { font-size: 12pt; margin: 12pt 0 4pt; border-bottom: 1pt solid #000; }
p { margin: 2pt 0; } a { color: #000; }
</style></head><body>${forWord(body)}</body></html>`;

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
