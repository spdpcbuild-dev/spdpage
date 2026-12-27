// One switch for dashboard sections, settings and editor forms.
export default function Toggle({ checked, onChange, children, ...props }) {
  return (
    <button
      type="button"
      role="switch"
      className="sp-switch"
      aria-checked={Boolean(checked)}
      onClick={() => onChange(!checked)}
      {...props}
    >
      <i aria-hidden="true" />
      {children != null && <span>{children}</span>}
    </button>
  );
}
