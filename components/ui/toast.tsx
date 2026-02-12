"use client";

import { toast as sonnerToast, Toaster } from "sonner";

// Re-export sonner's toast function with convenience methods
export const toast = {
  success: (message: string, description?: string) => 
    sonnerToast.success(message, { description }),
  error: (message: string, description?: string) => 
    sonnerToast.error(message, { description }),
  warning: (message: string, description?: string) => 
    sonnerToast.warning(message, { description }),
  info: (message: string, description?: string) => 
    sonnerToast.info(message, { description }),
  message: (message: string, description?: string) => 
    sonnerToast.message(message, { description }),
  loading: (message: string, description?: string) => 
    sonnerToast.loading(message, { description }),
  dismiss: (toastId?: string | number) => 
    sonnerToast.dismiss(toastId),
  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: Error) => string);
    }
  ) => sonnerToast.promise(promise, messages),
};

// Toast provider component to add to layout
export function ToastProvider() {
  return (
    <Toaster 
      position="top-right"
      toastOptions={{
        style: {
          background: '#fff',
          border: '1px solid #e2e8f0',
          padding: '12px 16px',
          color: '#1e293b',
        },
        className: 'font-sans',
      }}
      richColors
      closeButton
    />
  );
}

export { Toaster };
