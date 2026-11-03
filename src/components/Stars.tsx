export function Stars({ count, of = 3, size = "md" }: { count: number; of?: number; size?: "sm" | "md" | "lg" }) {
  return (
    <span className="stars" data-size={size} role="img" aria-label={`${count} of ${of} stars`}>
      {Array.from({ length: of }, (_, index) => (
        <svg key={index} viewBox="0 0 24 24" data-on={index < count || undefined} aria-hidden="true">
          <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
      ))}
    </span>
  );
}
