import { Fragment } from 'react';

// Heading whose words rise out of masks when it scrolls into view (animated in App.jsx).
export default function SplitHeading({ as: Tag = 'h2', children, className = '', ...rest }) {
  const words = String(children).split(' ');
  return (
    <Tag className={`split ${className}`} aria-label={children} data-split {...rest}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="mask" aria-hidden="true">
            <span className="mask__inner">{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}
