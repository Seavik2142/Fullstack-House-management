import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import ToastViewport from "../components/ui/ToastViewport.jsx";

const NotificationContext = createContext(null);

let nextToastId = 0;

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((toastId) => {
    const timer = timersRef.current.get(toastId);

    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(toastId);
    }

    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  }, []);

  const notify = useCallback(
    ({ type = "success", message, title = "", duration = 4200 }) => {
      const toastId = nextToastId + 1;
      nextToastId = toastId;

      setToasts((current) => [...current, { id: toastId, type, title, message }]);

      if (typeof window !== "undefined") {
        const timer = window.setTimeout(() => {
          dismiss(toastId);
        }, duration);

        timersRef.current.set(toastId, timer);
      }

      return toastId;
    },
    [dismiss]
  );

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current.clear();
    },
    []
  );

  const value = useMemo(
    () => ({
      notify,
      dismiss,
      showSuccess(message, options = {}) {
        return notify({ type: "success", message, ...options });
      },
      showError(message, options = {}) {
        return notify({ type: "error", duration: 5600, message, ...options });
      }
    }),
    [dismiss, notify]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </NotificationContext.Provider>
  );
}

export function useNotifier() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error("useNotifier must be used within NotificationProvider");
  }

  return context;
}
