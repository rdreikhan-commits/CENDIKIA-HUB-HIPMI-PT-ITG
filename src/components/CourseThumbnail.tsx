import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CourseThumbnailProps {
  src: string;
  alt: string;
  category?: string;
  className?: string;
}

export const CourseThumbnail: React.FC<CourseThumbnailProps> = ({
  src,
  alt,
  category,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 text-blue-600/70 mb-2" />
        <p className="text-xs font-semibold text-slate-700 line-clamp-2 max-w-[180px]">
          {category || alt}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
