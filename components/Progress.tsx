export default function Progress({ label }: { label: string }) {
  return (
    <div className="progress" role="status">
      <span className="progress-bar" />
      <p className="hint">{label}</p>
    </div>
  );
}
