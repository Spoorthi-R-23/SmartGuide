import * as Avatar from '@radix-ui/react-avatar';

/**
 * AvatarBadge: Displays a profile image with fallback to initials.
 * Props:
 * - name: string (used for alt text and initials)
 * - imageUrl?: string (optional, if available)
 * - initials?: string (fallback content)
 * - size?: 'sm' | 'md' | 'lg' (default 'md')
 */
export default function AvatarBadge({ name = 'User', imageUrl, initials, size = 'md' }) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-lg',
  }[size];

  return (
    <Avatar.Root className={`inline-flex items-center justify-center overflow-hidden rounded-full bg-blue-600 text-white font-bold ${sizeClasses}`}>
      {/* Image if provided */}
      {imageUrl ? (
        <Avatar.Image
          src={imageUrl}
          alt={`${name} avatar`}
          className="w-full h-full object-cover"
        />
      ) : null}

      {/* Fallback to initials */}
      <Avatar.Fallback
        delayMs={300}
        aria-label={`${name} avatar fallback`}
        className="flex items-center justify-center w-full h-full"
      >
        {initials || (name ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() : 'U')}
      </Avatar.Fallback>
    </Avatar.Root>
  );
}
