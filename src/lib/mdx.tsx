import { compileMDX } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import { mdxComponents } from '@/widgets/mdx-components';

/** Turns a lesson or song body (MDX) into React, with every widget available. */
export async function renderMdx(body: string) {
  const { content } = await compileMDX({
    source: body,
    components: mdxComponents,
    // Lessons are our own trusted files, so props like from={5} must survive (next-mdx-remote strips JS by default).
    options: { blockJS: false, mdxOptions: { remarkPlugins: [remarkGfm] } },
  });
  return content;
}
