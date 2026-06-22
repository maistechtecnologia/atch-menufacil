import { type ReactElement } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { cn } from '@/utils/cn';

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FormFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  required?: boolean;
  className?: string;
  children: (field: {
    value: any;
    onChange: (...event: any[]) => void;
    onBlur: () => void;
    ref: React.Ref<any>;
    name: string;
  }) => ReactElement;
}

export function FormField<T extends FieldValues>({ control, name, label, required, className, children }: FormFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={cn('space-y-1.5', className)}>
          {label && (
            <label className="block text-sm font-medium text-foreground leading-none">
              {label}
              {required && (
                <span className="text-destructive ml-0.5" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {children(field)}
          {fieldState.error && (
            <p role="alert" className="flex items-center gap-1 text-xs font-medium text-destructive">
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-destructive/20 text-destructive flex items-center justify-center text-[0.5rem] font-bold leading-none">!</span>
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
