import React from 'react';

/**
 * Lusion-signature vertical rolling text swap on hover.
 * Keeps screen-reader semantics single-voiced via aria-hidden on the animated clone.
 */
export default function LusionRollingText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`lusion-roll ${className}`}>
      <span className="lusion-roll-primary">{text}</span>
      <span className="lusion-roll-clone" aria-hidden="true">{text}</span>
    </span>
  );
}
