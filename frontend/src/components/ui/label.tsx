import type { LabelHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-[13px] font-medium leading-none text-foreground/90', className)} {...props} />;
}
