import { insigniaSrc } from '@/lib/profile-insignia';

/** Pixel-art achievement insignia (decorative; the name is always printed beside it). */
export function Insignia({
  id,
  earned,
  size = 'md',
}: {
  id: string;
  earned: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={insigniaSrc(id, earned)}
      alt=""
      aria-hidden="true"
      width={48}
      height={48}
      loading="lazy"
      className={`ins ${size === 'md' ? '' : size}`}
    />
  );
}
