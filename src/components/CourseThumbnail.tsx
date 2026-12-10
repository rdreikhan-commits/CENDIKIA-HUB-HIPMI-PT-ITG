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
        className={`w-full h-full bg-gradient-to-br from-cyan-50 via-teal-50 to-sky-100 flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 text-[#0FA3B1] mb-2" />
        <p className="text-xs font-bold text-[#084C61] line-clamp-2 max-w-[180px]">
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
      loading="eager"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
