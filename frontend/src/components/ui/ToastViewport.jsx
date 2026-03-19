export default function ToastViewport({ toasts, onDismiss }) {
  if (!toasts.length) {
    return null;
  }

  return (
    <div className="app-toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`app-toast app-toast--${toast.type}`}
          role={toast.type === "error" ? "alert" : "status"}
        >
          <span className="app-toast__indicator" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            {toast.title ? <p className="app-toast__title">{toast.title}</p> : null}
            <p className="app-toast__message">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="app-toast__close"
            aria-label="Dismiss notification"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
}
