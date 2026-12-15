// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

let path = '/garden/';
vi.mock('next/navigation', () => ({ usePathname: () => path }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { SiteNav } from '@/components/SiteNav';
import { WorldHeader } from '@/components/world/WorldHeader';
import { samePage } from '@/lib/scroll-top';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; vi.restoreAllMocks(); });

async function mount(node: React.ReactNode) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  root = createRoot(el);
  await act(async () => root!.render(node));
  return el;
}
const click = async (a: Element) => {
  const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
  await act(async () => { a.dispatchEvent(ev); });
  return ev.defaultPrevented;
};

describe('tapping where you already are goes back to the top', () => {
  it('the same location, however it is spelled', () => {
    expect(samePage('/garden/', '/garden')).toBe(true);
    expect(samePage('/learn', '/learn/')).toBe(true);
    expect(samePage('/habitats/', '/garden')).toBe(false);
    expect(samePage('/learn/plants/', '/learn')).toBe(false);
  });
  it('World tab on the Garden scrolls to the top and does not navigate', async () => {
    path = '/garden/';
    const scroll = vi.fn();
    window.scrollTo = scroll as unknown as typeof window.scrollTo;
    const el = await mount(<SiteNav />);
    const world = [...el.querySelectorAll('a')].find((a) => a.textContent === 'World')!;
    expect(await click(world)).toBe(true);
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });
  it('Explore on Explore too, but on a page deeper inside it the tab navigates (to the top of its own page)', async () => {
    const scroll = vi.fn();
    window.scrollTo = scroll as unknown as typeof window.scrollTo;
    path = '/learn/';
    let el = await mount(<SiteNav />);
    const explore = () => [...el.querySelectorAll('a')].find((a) => a.textContent === 'Explore')!;
    expect(await click(explore())).toBe(true);
    await act(async () => root?.unmount());
    scroll.mockClear();
    path = '/learn/plants/';
    el = await mount(<SiteNav />);
    expect(await click(explore())).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
  });
  it('a tab that is not the current one is an ordinary link', async () => {
    path = '/garden/';
    const el = await mount(<SiteNav />);
    const home = [...el.querySelectorAll('a')].find((a) => a.textContent === 'Home')!;
    expect(await click(home)).toBe(false);
  });
  it('the current World section tab scrolls to the top; the other two navigate', async () => {
    const scroll = vi.fn();
    window.scrollTo = scroll as unknown as typeof window.scrollTo;
    const el = await mount(<WorldHeader active="habitats" />);
    expect(await click(el.querySelector('[data-world-tab=habitats]')!)).toBe(true);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(await click(el.querySelector('[data-world-tab=garden]')!)).toBe(false);
    expect(await click(el.querySelector('[data-world-tab=seed-shelf]')!)).toBe(false);
  });
});
