import { compileMDX } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import { mdxComponents } from '@/widgets/mdx-components';

/** Turns a lesson or song body (MDX) into React, with every widget available (screen versions unless told otherwise). */
export async function renderMdx(body: string, components: typeof mdxComponents = mdxComponents) {
  const { content } = await compileMDX({
    source: body,
    components,
    // Lessons are our own trusted files, so props like from={5} must survive (next-mdx-remote strips JS by default).
    options: { blockJS: false, mdxOptions: { remarkPlugins: [remarkGfm] } },
  });
  return content;
}
