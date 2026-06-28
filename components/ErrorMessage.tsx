/**
 * Error message display.
 *
 * Surfaces API, data-fetch, or agent failures with a user-friendly
 * message and optional retry action.
 */

type ErrorMessageProps = {
  message?: string;
};

export function ErrorMessage({
  message = "Something went wrong.",
}: ErrorMessageProps) {
  return (
    <div role="alert" className="text-sm text-red-600">
      {message}
    </div>
  );
}
