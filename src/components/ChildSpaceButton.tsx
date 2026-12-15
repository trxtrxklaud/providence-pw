import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { KIDS_ENABLED } from '../modules/kids/config';

export interface ChildSpaceButtonProps {
  childId: number | string;
  basePath?: string;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ChildSpaceButton({
  childId,
  basePath = '/parent/kids',
  className = '',
  onClick,
}: ChildSpaceButtonProps) {
  const navigate = useNavigate();

  if (!KIDS_ENABLED) {
    return null;
  }

  const normalizedBase = basePath.replace(/\/+$/, '');
  const target = `${normalizedBase}/${childId}/materials`;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onClick?.(event);
    if (!event.defaultPrevented) {
      navigate(target);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      data-testid={`child-space-btn-${childId}`}
      className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer ${className}`.trim()}
    >
      <Sparkles className="w-3.5 h-3.5 shrink-0" />
      <span>مساحة الطفل</span>
    </button>
  );
}

export default ChildSpaceButton;
